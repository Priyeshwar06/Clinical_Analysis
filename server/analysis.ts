export interface PeriodAnalysis {
  [period: string]: string[];
}

export interface VisitMapping {
  [assessment: string]: {
    visits: string[];
    count: number;
  };
}

export interface Statistics {
  totalVisits: number;
  totalPeriods: number;
  totalAssessments: number;
  totalRows: number;
}

export function analyzePeriods(
  headers: string[],
  rows: string[][],
  periodRowIndex: number = 0,
  visitRowIndex: number = 1
): PeriodAnalysis {
  if (rows.length <= Math.max(periodRowIndex, visitRowIndex)) {
    return {};
  }

  const periodRow = rows[periodRowIndex] || [];
  const visitRow = rows[visitRowIndex] || [];
  
  const result: PeriodAnalysis = {};
  
  // Skip first column (usually row labels)
  for (let i = 1; i < Math.min(periodRow.length, visitRow.length); i++) {
    const period = String(periodRow[i] || '').trim();
    const visit = String(visitRow[i] || '').trim();
    
    if (period && visit) {
      if (!result[period]) {
        result[period] = [];
      }
      if (!result[period].includes(visit)) {
        result[period].push(visit);
      }
    }
  }
  
  return result;
}

export function analyzeVisitMapping(
  headers: string[],
  rows: string[][],
  visitRowIndex: number = 1,
  dataStartRow: number = 2
): VisitMapping {
  if (rows.length <= dataStartRow) {
    return {};
  }

  const visitRow = rows[visitRowIndex] || [];
  const visits = visitRow.slice(1).map(v => String(v).trim());
  
  const result: VisitMapping = {};
  
  // Process data rows
  for (let rowIdx = dataStartRow; rowIdx < rows.length; rowIdx++) {
    const row = rows[rowIdx];
    const assessmentName = String(row[0] || '').trim();
    
    if (!assessmentName) continue;
    
    const mappedVisits: string[] = [];
    
    for (let colIdx = 1; colIdx < row.length && colIdx <= visits.length; colIdx++) {
      const cellValue = String(row[colIdx] || '').trim();
      
      // Check if cell has a marker (any non-empty value)
      if (cellValue && cellValue.toLowerCase() !== 'none' && cellValue.toLowerCase() !== 'nan') {
        const visitName = visits[colIdx - 1];
        if (visitName) {
          mappedVisits.push(visitName);
        }
      }
    }
    
    if (mappedVisits.length > 0) {
      result[assessmentName] = {
        visits: mappedVisits,
        count: mappedVisits.length,
      };
    }
  }
  
  return result;
}

export function calculateStatistics(
  headers: string[],
  rows: string[][],
  periodAnalysis: PeriodAnalysis,
  visitMapping: VisitMapping
): Statistics {
  const uniqueVisits = new Set<string>();
  
  Object.values(periodAnalysis).forEach(visits => {
    visits.forEach(v => uniqueVisits.add(v));
  });
  
  return {
    totalVisits: uniqueVisits.size,
    totalPeriods: Object.keys(periodAnalysis).length,
    totalAssessments: Object.keys(visitMapping).length,
    totalRows: rows.length,
  };
}

export function convertToObjectArray(headers: string[], rows: string[][]): Record<string, any>[] {
  return rows.map(row => {
    const obj: Record<string, any> = {};
    headers.forEach((header, idx) => {
      obj[header] = row[idx] || '';
    });
    return obj;
  });
}
