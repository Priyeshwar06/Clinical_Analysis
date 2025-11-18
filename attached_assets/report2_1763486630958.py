# python
import os
import re
import json
from typing import List, Dict, Any

import streamlit as st
import pandas as pd
import numpy as np
import pdfplumber

from dotenv import load_dotenv
from sentence_transformers import SentenceTransformer
from rank_bm25 import BM25Okapi
import google.generativeai as genai

# Try FAISS; fall back to NumPy if not available
try:
    import faiss
    FAISS_AVAILABLE = True
except Exception:
    FAISS_AVAILABLE = False

try:
    from google.api_core.exceptions import ResourceExhausted as GoogleResourceExhausted
except Exception:
    GoogleResourceExhausted = None


###############################################################################
# Configuration: set your local paths and defaults
###############################################################################
# Update these to your actual local files
EXCEL_PATH = "extracted_table.xlsx"
EXCEL_SHEET = None  # None for first sheet, or a name/index
PDF_PATH = "Prot_0.pdf"

DEFAULT_PROMPT = "generate the report for no of patient involved under the trial and how many sites are the there.."

# Embeddings and retrieval limits
EMBED_MODEL = "BAAI/bge-m3"
TEMPERATURE = 0.2

# Keep token usage modest
MAX_TABLE_ROWS_TO_INDEX = 2000
MAX_PDF_PAGES_TO_INDEX = 150
RETRIEVE_TOP_K = 12
CONTEXT_SNIPPET_LIMIT = 20
CHUNK_MAX_LEN = 800
CHUNK_OVERLAP = 100


###############################################################################
# Utilities
###############################################################################
def simple_clean(text: str) -> str:
    if not text:
        return ""
    text = text.replace("x00", " ").strip()
    text = re.sub(r"\s+", " ", text)
    return text

def chunk_text(text: str, max_len: int = CHUNK_MAX_LEN, overlap: int = CHUNK_OVERLAP) -> List[str]:
    words = text.split()
    chunks = []
    i = 0
    step = max(1, max_len - overlap)
    while i < len(words):
        chunk_words = words[i:i + max_len]
        chunks.append(" ".join(chunk_words))
        i += step
    return chunks

def detect_datetime_cols(df: pd.DataFrame) -> List[str]:
    cols = []
    for c in df.columns:
        if pd.api.types.is_datetime64_any_dtype(df[c]):
            cols.append(c)
        else:
            try:
                pd.to_datetime(df[c], errors="raise")
                cols.append(c)
            except Exception:
                pass
    return list(dict.fromkeys(cols))

def ensure_datetime(df: pd.DataFrame, cols: List[str]) -> pd.DataFrame:
    for c in cols:
        try:
            df[c] = pd.to_datetime(df[c], errors="coerce")
        except Exception:
            pass
    return df

def pick_groupby_candidates(df: pd.DataFrame, max_uniques: int = 25) -> List[str]:
    candidates = []
    for c in df.columns:
        if df[c].dtype == "object" or pd.api.types.is_categorical_dtype(df[c]) or df[c].dtype == "bool":
            nunique = df[c].nunique(dropna=True)
            if 1 < nunique <= max_uniques:
                candidates.append(c)
    return candidates[:5]


###############################################################################
# Retrieval index (dense + sparse hybrid)
###############################################################################
@st.cache_resource(show_spinner=False)
def get_embedder(model_name: str = EMBED_MODEL) -> SentenceTransformer:
    return SentenceTransformer(model_name)

class TextIndex:
    def __init__(self, model_name: str = EMBED_MODEL):
        self.embedder = get_embedder(model_name)
        self.docs: List[Dict[str, Any]] = []
        self.embeddings = None
        self.faiss_index = None
        self.bm25 = None

    def add_documents(self, docs: List[Dict[str, Any]]) -> None:
        for d in docs:
            d["text"] = simple_clean(d.get("text", ""))
        self.docs.extend(docs)

    def build(self) -> None:
        texts = [d["text"] for d in self.docs]
        if not texts:
            return
        X = self.embedder.encode(texts, batch_size=64, show_progress_bar=False, normalize_embeddings=True)
        self.embeddings = np.array(X, dtype=np.float32)

        if FAISS_AVAILABLE:
            self.faiss_index = faiss.IndexFlatIP(self.embeddings.shape[1])
            self.faiss_index.add(self.embeddings)

        tokenized = [t.lower().split() for t in texts]
        self.bm25 = BM25Okapi(tokenized)

    def _dense_search_scores(self, query: str, k: int) -> Dict[int, float]:
        if self.embeddings is None:
            return {}
        q_emb = self.embedder.encode([query], normalize_embeddings=True)
        q = np.array(q_emb, dtype=np.float32)

        if FAISS_AVAILABLE and self.faiss_index is not None:
            D, I = self.faiss_index.search(q, k * 3)
            return {int(idx): float(score) for idx, score in zip(I[0], D[0]) if idx != -1}
        else:
            sims = (self.embeddings @ q.T).ravel()  # embeddings are normalized, dot ~ cosine
            top_idx = np.argsort(-sims)[:k * 3]
            return {int(i): float(sims[i]) for i in top_idx}

    def search(self, query: str, k: int = RETRIEVE_TOP_K, alpha_dense: float = 0.65, alpha_sparse: float = 0.35) -> List[Dict[str, Any]]:
        if self.embeddings is None or self.bm25 is None:
            return []

        dense_scores = self._dense_search_scores(query, k)

        sparse_raw = self.bm25.get_scores(query.lower().split())
        sparse_scores = {}
        if len(sparse_raw) > 0:
            arr = np.array(sparse_raw, dtype=np.float32)
            maxv = np.max(arr)
            if maxv > 0:
                arr = arr / (maxv + 1e-9)
            for i, sc in enumerate(arr):
                sparse_scores[i] = float(sc)

        combined = []
        candidate_ids = set(dense_scores.keys()) | set(sparse_scores.keys())
        for i in candidate_ids:
            score = alpha_dense * dense_scores.get(i, 0.0) + alpha_sparse * sparse_scores.get(i, 0.0)
            combined.append((i, score))
        combined.sort(key=lambda x: x[1], reverse=True)

        hits = []
        for i, sc in combined[:k]:
            d = self.docs[i].copy()
            d["score"] = float(sc)
            hits.append(d)
        return hits


###############################################################################
# PDF and DataFrame ingestion
###############################################################################
def extract_pdf_text_chunks(pdf_path: str, max_pages: int = MAX_PDF_PAGES_TO_INDEX) -> List[Dict[str, Any]]:
    docs = []
    with pdfplumber.open(pdf_path) as pdf:
        pages = list(pdf.pages)
        for p_idx, page in enumerate(pages[:max_pages], start=1):
            try:
                text = page.extract_text() or ""
            except Exception:
                text = ""
            text = simple_clean(text)
            if not text:
                continue
            chunks = chunk_text(text, max_len=CHUNK_MAX_LEN, overlap=CHUNK_OVERLAP)
            for ci, chunk in enumerate(chunks):
                docs.append({
                    "id": f"pdf:{os.path.basename(pdf_path)}:p{p_idx}:c{ci}",
                    "text": chunk,
                    "metadata": {"source": "pdf", "file": os.path.basename(pdf_path), "page": p_idx, "chunk_idx": ci}
                })
    return docs

def dataframe_to_docs(df: pd.DataFrame, table_name: str = "input", max_rows: int = MAX_TABLE_ROWS_TO_INDEX) -> List[Dict[str, Any]]:
    docs = []
    df = df.copy()
    if "_row_id" not in df.columns:
        df["_row_id"] = [f"r_{i}" for i in range(len(df))]

    if len(df) > max_rows:
        df = df.iloc[:max_rows].copy()

    for _, row in df.iterrows():
        kv_pairs = []
        for c in df.columns:
            val = row[c]
            if pd.isna(val):
                continue
            kv_pairs.append(f"{c}={val}")
        text = "; ".join(kv_pairs)
        rid = row["_row_id"]
        docs.append({
            "id": f"table:{table_name}:{rid}",
            "text": text,
            "metadata": {"source": "table", "table": table_name, "row_id": str(rid)}
        })
    return docs

def compute_precomputed_aggregates(df: pd.DataFrame) -> Dict[str, Any]:
    agg = {"row_count": int(len(df))}
    numeric_cols = [c for c in df.columns if pd.api.types.is_numeric_dtype(df[c])]
    num_stats = {}
    for c in numeric_cols:
        col = df[c].dropna()
        num_stats[c] = {
            "count": int(col.shape[0]),
            "sum": float(col.sum()) if col.shape[0] else None,
            "mean": float(col.mean()) if col.shape[0] else None,
            "min": float(col.min()) if col.shape[0] else None,
            "max": float(col.max()) if col.shape[0] else None,
        }
    agg["numeric_stats"] = num_stats

    dt_cols = detect_datetime_cols(df)
    df = ensure_datetime(df, dt_cols)
    dt_ranges = {}
    for c in dt_cols:
        col = df[c].dropna()
        if len(col):
            try:
                dt_ranges[c] = {"min": str(col.min().date()), "max": str(col.max().date())}
            except Exception:
                pass
    agg["datetime_ranges"] = dt_ranges

    group_candidates = pick_groupby_candidates(df)
    groupby_stats = {}
    for c in group_candidates:
        vc = df[c].value_counts(dropna=True)
        groupby_stats[c] = {str(idx): int(v) for idx, v in vc.items()}
    agg["groupby_counts"] = groupby_stats

    return agg

def aggregates_to_docs(aggregates: Dict[str, Any], table_name: str = "input") -> List[Dict[str, Any]]:
    text = json.dumps(aggregates, ensure_ascii=False)
    return [{
        "id": f"agg:{table_name}",
        "text": f"Precomputed aggregates for table={table_name}: {text}",
        "metadata": {"source": "aggregate", "table": table_name}
    }]


###############################################################################
# Gemini resolver and generator (avoid experimental models, handle quota)
###############################################################################
GEMINI_PREFERRED = [
    "gemini-1.5-flash-latest",
    "gemini-1.5-flash",
    "gemini-1.5-pro-latest",
    "gemini-1.5-pro",
]

def _filter_supported_models(models) -> List[str]:
    supported = []
    for m in models:
        methods = getattr(m, "supported_generation_methods", []) or []
        name = m.name
        # Exclude experimental (exp) and 2.5 series if they cause zero quota for your account
        if ("generateContent" in methods or "generate_content" in methods) and ("exp" not in name) and ("2.5" not in name):
            supported.append(name)
    return supported

@st.cache_resource(show_spinner=False)
def resolve_and_init_gemini(preferred_names=GEMINI_PREFERRED, temperature: float = TEMPERATURE):
    load_dotenv()
    api_key = os.getenv("GOOGLE_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GOOGLE_API_KEY is not set. Add it to your .env file.")
    genai.configure(api_key=api_key)

    models = list(genai.list_models())
    supported = _filter_supported_models(models)

    chosen = None
    for cand in preferred_names:
        cand_with_prefix = cand if cand.startswith("models/") else f"models/{cand}"
        if cand_with_prefix in supported:
            chosen = cand_with_prefix
            break
    if not chosen:
        if supported:
            chosen = supported[0]
        else:
            raise RuntimeError("No Gemini models supporting generateContent were found for your account/API key.")

    model = genai.GenerativeModel(chosen)
    return model, temperature, chosen

def is_resource_exhausted(exc: Exception) -> bool:
    if GoogleResourceExhausted and isinstance(exc, GoogleResourceExhausted):
        return True
    msg = str(exc).lower()
    return "resourceexhausted" in msg or "quota" in msg or "rate limit" in msg

def gemini_generate(model, temperature: float, prompt: str) -> str:
    try:
        resp = model.generate_content(prompt, generation_config={"temperature": temperature})
        return (resp.text or "").strip()
    except Exception as e:
        if is_resource_exhausted(e):
            try:
                fallback_name = "models/gemini-1.5-flash-latest"
                fallback_model = genai.GenerativeModel(fallback_name)
                resp = fallback_model.generate_content(prompt[:12000], generation_config={"temperature": temperature})
                return (resp.text or "").strip()
            except Exception as e2:
                raise e2
        raise e


###############################################################################
# RAG Engine (compact: only patients and sites, no sources)
###############################################################################
class RAGEngine:
    def __init__(self, model, temperature: float, embed_model: str = EMBED_MODEL):
        self.index = TextIndex(model_name=embed_model)
        self.model = model
        self.temperature = temperature
        self.aggregates: Dict[str, Any] = {}
        self.table_name = "input"
        self.retrieve_k = RETRIEVE_TOP_K
        self.context_limit = CONTEXT_SNIPPET_LIMIT

    def ingest(self, df: pd.DataFrame, pdf_path: str, table_name: str = "input") -> None:
        self.table_name = table_name
        df_docs = dataframe_to_docs(df, table_name=table_name, max_rows=MAX_TABLE_ROWS_TO_INDEX)
        agg = compute_precomputed_aggregates(df)
        self.aggregates = agg
        agg_docs = aggregates_to_docs(agg, table_name=table_name)
        pdf_docs = extract_pdf_text_chunks(pdf_path, max_pages=MAX_PDF_PAGES_TO_INDEX)
        all_docs = df_docs + agg_docs + pdf_docs
        self.index.add_documents(all_docs)
        self.index.build()

    def retrieve(self, query: str) -> List[Dict[str, Any]]:
        return self.index.search(query, k=self.retrieve_k)

    def build_prompt(self, user_prompt: str, retrieved: List[Dict[str, Any]]) -> str:
        instructions = """
You are preparing a compact clinical trial summary. Return ONLY the requested metrics:
- Number of patients involved/enrolled/planned.
- Number of trial sites (planned or active).
Rules:
- Output must be concise and formatted as Markdown.
- Do NOT include citations or a Source column.
- Do NOT include any extra sections beyond those specified below.
- If a value is a range, provide it as a concise range (e.g., 25-30).
- If unknown, leave the table cell blank, and add a short Notes section listing missing items.
"""

        aggregates_block = json.dumps(self.aggregates, ensure_ascii=False)

        context_lines = []
        for h in retrieved[:self.context_limit]:
            snippet = h["text"]
            context_lines.append(snippet)
        context = "\n".join(context_lines)

        output_schema = """
Return only these sections in Markdown:

Summary
A single short sentence mentioning the patients and sites, if available.

Enrollment and Sites
| Metric | Value | Unit |
|---|---|---|
| Number of patients |  |  |
| Number of sites |  |  |

Notes
- List any missing or ambiguous items briefly.
"""

        final_prompt = f"""
{instructions}

User prompt:
{user_prompt}

Precomputed aggregates (optional reference):
{aggregates_block}

Retrieved context:
{context}

{output_schema}

Produce only the sections above, no other content.
"""
        return final_prompt

    def generate_report(self, user_prompt: str) -> str:
        try:
            retrieved = self.retrieve(user_prompt)
            prompt = self.build_prompt(user_prompt, retrieved)
            return gemini_generate(self.model, self.temperature, prompt)
        except Exception as e:
            if is_resource_exhausted(e):
                self.retrieve_k = max(8, self.retrieve_k // 2)
                self.context_limit = max(12, self.context_limit // 2)
                retrieved = self.retrieve(user_prompt)
                prompt = self.build_prompt(user_prompt, retrieved)
                return gemini_generate(self.model, self.temperature, prompt)
            raise e


###############################################################################
# Streamlit UI
###############################################################################
st.set_page_config(page_title="Clinical Trial RAG Report (Excel + PDF -> Gemini)", layout="wide")

st.title("Clinical Trial RAG Report (Excel + PDF -> Gemini)")
st.caption("Reads local Excel and PDF, builds a RAG index, and generates a compact report with number of patients and sites only.")

with st.expander("Paths and settings", expanded=True):
    st.write("Using the paths defined inside the code. Update EXCEL_PATH and PDF_PATH at the top of this file.")
    st.write(f"Excel: {EXCEL_PATH}")
    st.write(f"PDF: {PDF_PATH}")
    prompt_text = st.text_area("Prompt", value=DEFAULT_PROMPT, height=80)

colA, colB = st.columns([1, 1])

with colA:
    if st.button("Load data and build index", type="primary"):
        try:
            if not os.path.exists(EXCEL_PATH):
                st.error(f"Excel not found: {EXCEL_PATH}")
                st.stop()
            if not os.path.exists(PDF_PATH):
                st.error(f"PDF not found: {PDF_PATH}")
                st.stop()

            read_kwargs = {}
            if EXCEL_SHEET is not None:
                read_kwargs["sheet_name"] = EXCEL_SHEET
            df = pd.read_excel(EXCEL_PATH, **read_kwargs)

            st.success(f"Loaded Excel with {len(df):,} rows and {len(df.columns)} columns.")
            st.dataframe(df.head(25), use_container_width=True)

            with st.spinner("Resolving Gemini model and building the hybrid index..."):
                model, temp, resolved_name = resolve_and_init_gemini(temperature=TEMPERATURE)
                st.info(f"Using Gemini model: {resolved_name}")
                rag = RAGEngine(model=model, temperature=temp, embed_model=EMBED_MODEL)
                rag.ingest(df=df, pdf_path=PDF_PATH, table_name="input")
                st.session_state["rag"] = rag
                st.success("Index built successfully.")
        except Exception as e:
            st.exception(e)

with colB:
    if st.button("Generate report"):
        if "rag" not in st.session_state:
            st.warning("Please load data and build the index first.")
        else:
            with st.spinner("Generating report with Gemini..."):
                try:
                    rag: RAGEngine = st.session_state["rag"]
                    report_md = rag.generate_report(prompt_text)
                    st.session_state["report_md"] = report_md
                    st.success("Report generated.")
                except Exception as e:
                    if is_resource_exhausted(e):
                        st.error("Gemini quota/rate limit exceeded. Please check your plan and usage.")
                        st.info("See: https://ai.google.dev/gemini-api/docs/rate-limits and https://ai.dev/usage?tab=rate-limit")
                    st.exception(e)

if "report_md" in st.session_state:
    st.subheader("Report")
    st.markdown(st.session_state["report_md"])
    st.download_button(
        "Download report.md",
        data=st.session_state["report_md"].encode("utf-8"),
        file_name="clinical_trial_report.md",
        mime="text/markdown"
    )

st.markdown("---")
st.caption("If values are missing in the PDF or table, the report will leave cells blank and list them under Notes.")
