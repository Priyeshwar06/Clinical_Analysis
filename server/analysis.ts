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
  visitCollectionCounts?: Record<string, number>;
  collectionItemFrequency?: Record<string, number>;
  windowPeriods?: Record<string, string>;
  daysAndWeeks?: Record<string, { days?: string; weeks?: string }>;
  notationCounts?: Record<string, number>;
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
  
  // Calculate additional analytics
  const visitCollectionCounts = calculateVisitCollectionCounts(headers, rows);
  const collectionItemFrequency = calculateCollectionItemFrequency(headers, rows);
  const windowPeriods = parseWindowPeriods(headers, rows);
  const daysAndWeeks = parseDaysAndWeeks(headers, rows);
  const notationCounts = countNotations(headers, rows);
  
  return {
    totalVisits: uniqueVisits.size,
    totalPeriods: Object.keys(periodAnalysis).length,
    totalAssessments: Object.keys(visitMapping).length,
    totalRows: rows.length,
    visitCollectionCounts,
    collectionItemFrequency,
    windowPeriods,
    daysAndWeeks,
    notationCounts,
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

// Calculate total number of collections for each visit
export function calculateVisitCollectionCounts(
  headers: string[],
  rows: string[][],
  visitRowIndex: number = 1,
  dataStartRow: number = 2
): Record<string, number> {
  if (rows.length <= dataStartRow) {
    return {};
  }

  const visitRow = rows[visitRowIndex] || [];
  const visits = visitRow.slice(1).map(v => String(v).trim());
  const collectionCounts: Record<string, number> = {};

  // Initialize counts
  visits.forEach(visit => {
    if (visit) {
      collectionCounts[visit] = 0;
    }
  });

  // Count collections for each visit
  for (let rowIdx = dataStartRow; rowIdx < rows.length; rowIdx++) {
    const row = rows[rowIdx];
    
    for (let colIdx = 1; colIdx < row.length && colIdx <= visits.length; colIdx++) {
      const cellValue = String(row[colIdx] || '').trim();
      const visitName = visits[colIdx - 1];
      
      // Check if cell has a marker (any non-empty value)
      if (cellValue && cellValue.toLowerCase() !== 'none' && cellValue.toLowerCase() !== 'nan' && visitName) {
        collectionCounts[visitName] = (collectionCounts[visitName] || 0) + 1;
      }
    }
  }

  return collectionCounts;
}

// Calculate how many times each collection item is collected
export function calculateCollectionItemFrequency(
  headers: string[],
  rows: string[][],
  dataStartRow: number = 2
): Record<string, number> {
  if (rows.length <= dataStartRow) {
    return {};
  }

  const frequency: Record<string, number> = {};

  // Process data rows
  for (let rowIdx = dataStartRow; rowIdx < rows.length; rowIdx++) {
    const row = rows[rowIdx];
    const assessmentName = String(row[0] || '').trim();
    
    if (!assessmentName) continue;
    
    // Count how many times this assessment appears across all visits
    let count = 0;
    for (let colIdx = 1; colIdx < row.length; colIdx++) {
      const cellValue = String(row[colIdx] || '').trim();
      if (cellValue && cellValue.toLowerCase() !== 'none' && cellValue.toLowerCase() !== 'nan') {
        count++;
      }
    }
    
    if (count > 0) {
      frequency[assessmentName] = count;
    }
  }

  return frequency;
}

// Parse and extract window periods from headers or rows
export function parseWindowPeriods(
  headers: string[],
  rows: string[][]
): Record<string, string> {
  const windowPeriods: Record<string, string> = {};
  
  // Look for window period information in the first few rows
  for (let i = 0; i < Math.min(5, rows.length); i++) {
    const row = rows[i];
    for (let j = 0; j < row.length; j++) {
      const cell = String(row[j] || '').trim();
      // Match patterns like "±3 days", "+/- 7 days", "Window: 2 weeks"
      const windowMatch = cell.match(/([±+\/-]+\s*\d+\s*(day|week|hour)s?)/gi);
      if (windowMatch) {
        const key = headers[j] || `Column ${j}`;
        windowPeriods[key] = windowMatch.join(', ');
      }
    }
  }
  
  return windowPeriods;
}

// Parse days and weeks from the table
export function parseDaysAndWeeks(
  headers: string[],
  rows: string[][],
  periodRowIndex: number = 0
): Record<string, { days?: string; weeks?: string }> {
  if (rows.length <= periodRowIndex) {
    return {};
  }

  const result: Record<string, { days?: string; weeks?: string }> = {};
  
  // Check headers for day/week information
  headers.forEach((header, idx) => {
    const headerLower = header.toLowerCase();
    if (headerLower.includes('day') || headerLower.includes('week')) {
      result[header] = {};
      
      const dayMatch = header.match(/day\s*(\d+)/i);
      const weekMatch = header.match(/week\s*(\d+)/i);
      
      if (dayMatch) result[header].days = dayMatch[1];
      if (weekMatch) result[header].weeks = weekMatch[1];
    }
  });
  
  // Check the period row for day/week information
  const periodRow = rows[periodRowIndex] || [];
  periodRow.forEach((cell, idx) => {
    const cellStr = String(cell).trim();
    const dayMatch = cellStr.match(/day\s*(\d+)/i) || cellStr.match(/d(\d+)/i);
    const weekMatch = cellStr.match(/week\s*(\d+)/i) || cellStr.match(/w(\d+)/i);
    
    if (dayMatch || weekMatch) {
      const key = headers[idx] || cellStr;
      if (!result[key]) result[key] = {};
      if (dayMatch) result[key].days = dayMatch[1];
      if (weekMatch) result[key].weeks = weekMatch[1];
    }
  });
  
  return result;
}

// Count different notations used in the table
export function countNotations(
  headers: string[],
  rows: string[][],
  dataStartRow: number = 2
): Record<string, number> {
  const notations: Record<string, number> = {};
  
  // Process data rows
  for (let rowIdx = dataStartRow; rowIdx < rows.length; rowIdx++) {
    const row = rows[rowIdx];
    
    for (let colIdx = 1; colIdx < row.length; colIdx++) {
      const cellValue = String(row[colIdx] || '').trim();
      
      if (cellValue && cellValue.toLowerCase() !== 'none' && cellValue.toLowerCase() !== 'nan') {
        notations[cellValue] = (notations[cellValue] || 0) + 1;
      }
    }
  }
  
  return notations;
}
