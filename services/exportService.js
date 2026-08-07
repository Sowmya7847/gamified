/**
 * Export Service
 * Formats statistics datasets into Excel-compatible CSV string streams.
 */

/**
 * Convert headers and rows of values to CSV format.
 * Prepends UTF-8 Byte Order Mark (BOM) to force Excel compatibility.
 * @param {Array<string>} headers - Table column headers.
 * @param {Array<Array>} rows - Grid of row value arrays.
 * @returns {string} Fully escaped CSV payload.
 */
const convertToCSV = (headers, rows) => {
  const BOM = '\uFEFF';

  const formatField = (field) => {
    const stringified = String(field === null || field === undefined ? '' : field);
    // Double quote field and escape internal quotes if special chars exist
    if (stringified.includes(',') || stringified.includes('"') || stringified.includes('\n') || stringified.includes('\r')) {
      return `"${stringified.replace(/"/g, '""')}"`;
    }
    return stringified;
  };

  const headerLine = headers.map(formatField).join(',');
  const rowLines = rows.map(row => row.map(formatField).join(','));

  return BOM + [headerLine, ...rowLines].join('\r\n');
};

module.exports = {
  convertToCSV
};
