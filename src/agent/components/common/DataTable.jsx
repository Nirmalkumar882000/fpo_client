import React, { useState, useMemo } from 'react';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';

export const DataTable = ({
  columns,
  data,
  searchPlaceholder = 'Search records...',
  filterKey,
  filterOptions = [],
  // Optional grouped filters: [{ label, options: [{ value, label, match: (row) => bool }] }].
  // When given, it replaces filterKey / filterOptions and shows a count per option.
  filterGroups,
  itemsPerPage = 10,
  // Serial number column (S.No) on the left; continues across pages.
  showSerial = true
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterValue, setFilterValue] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  const groupedOptions = useMemo(
    () => (filterGroups || []).flatMap(g => g.options),
    [filterGroups]
  );

  const filteredData = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const activeOption = groupedOptions.find(o => o.value === filterValue);
    return data.filter(item => {
      // Search filter — nested fields (e.g. buyerDetails.name) are searched too.
      const matchesSearch = term === '' || Object.values(item).some(val =>
        (val !== null && typeof val === 'object' ? JSON.stringify(val) : String(val ?? ''))
          .toLowerCase()
          .includes(term)
      );

      // Category / Status filter
      const matchesFilter = filterValue === 'ALL' ||
        (filterGroups
          ? !activeOption || activeOption.match(item)
          : !filterKey || item[filterKey] === filterValue);

      return matchesSearch && matchesFilter;
    });
  }, [data, searchTerm, filterKey, filterValue, filterGroups, groupedOptions]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  return (
    <div className="bg-white rounded-2xl border border-[#C8E4D6] shadow-xs overflow-hidden">
      {/* Top Filter Bar */}
      <div className="p-4 border-b border-[#D9E4E3] bg-[#F8FCFA] flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#007D6B]" size={16} />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-9 pr-4 py-2 bg-white border border-[#C8E4D6] rounded-xl text-sm text-[#081E24] focus:outline-none focus:ring-2 focus:ring-[#007D6B] transition"
          />
        </div>

        {filterGroups && (
          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <span className="text-xs font-semibold text-[#00353E] whitespace-nowrap">Filter:</span>
            <select
              value={filterValue}
              onChange={(e) => {
                setFilterValue(e.target.value);
                setCurrentPage(1);
              }}
              className="flex-1 sm:flex-none px-3 py-2 bg-white border border-[#C8E4D6] rounded-xl text-xs font-semibold text-[#081E24] focus:outline-none focus:ring-2 focus:ring-[#007D6B]"
            >
              <option value="ALL">All ({data.length})</option>
              {filterGroups.map(group => (
                <optgroup key={group.label} label={group.label}>
                  {group.options.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} ({data.filter(opt.match).length})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {filterValue !== 'ALL' && (
              <button
                type="button"
                onClick={() => {
                  setFilterValue('ALL');
                  setCurrentPage(1);
                }}
                className="text-[11px] font-semibold text-[#007D6B] hover:underline whitespace-nowrap"
              >
                Clear
              </button>
            )}
          </div>
        )}

        {!filterGroups && filterOptions.length > 0 && (
          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <span className="text-xs font-semibold text-[#00353E] whitespace-nowrap">Filter:</span>
            <select
              value={filterValue}
              onChange={(e) => {
                setFilterValue(e.target.value);
                setCurrentPage(1);
              }}
              className="flex-1 sm:flex-none px-3 py-2 bg-white border border-[#C8E4D6] rounded-xl text-xs font-semibold text-[#081E24] focus:outline-none focus:ring-2 focus:ring-[#007D6B]"
            >
              <option value="ALL">All Statuses</option>
              {filterOptions.map((opt, i) => (
                <option key={i} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Table Content */}
      <div className="w-full overflow-x-auto">
        <table className="w-full text-left text-xs text-[#081E24]">
          <thead className="bg-[#EAF6F0] border-b border-[#C8E4D6] text-[10.5px] font-bold text-[#00353E] uppercase tracking-wider">
            <tr>
              {showSerial && (
                <th className="pl-4 pr-2 py-2.5 w-12 whitespace-nowrap text-center">S.No</th>
              )}
              {columns.map((col, idx) => (
                <th key={idx} className={`px-3 py-2.5 whitespace-nowrap ${col.className || ''}`}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (showSerial ? 1 : 0)} className="px-4 py-12 text-center text-slate-400">
                  <p className="text-base font-semibold text-slate-600">No records found</p>
                  <p className="text-xs mt-1">Try adjusting your search or filter criteria.</p>
                </td>
              </tr>
            ) : (
              paginatedData.map((row, rowIdx) => (
                <tr key={row.id || rowIdx} className="hover:bg-[#f4f8f7] transition">
                  {showSerial && (
                    <td className="pl-4 pr-2 py-2.5 align-middle text-center text-xs font-semibold text-slate-400 tabular-nums">
                      {(currentPage - 1) * itemsPerPage + rowIdx + 1}
                    </td>
                  )}
                  {columns.map((col, colIdx) => (
                    <td key={colIdx} className={`px-3 py-2.5 align-middle break-words ${col.className?.includes('text-right') ? 'whitespace-nowrap' : 'max-w-[220px]'} ${col.className || ''}`}>
                      {col.render ? col.render(row) : row[col.accessor]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="px-4 sm:px-5 py-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          Showing {filteredData.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to{' '}
          {Math.min(currentPage * itemsPerPage, filteredData.length)} of {filteredData.length} entries
        </span>

        <div className="flex items-center space-x-1">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="px-2 font-medium">Page {currentPage} of {totalPages}</span>
          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
