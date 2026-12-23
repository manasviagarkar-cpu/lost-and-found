import { AdminItem } from '../types';

function escapeCsvCell(raw: unknown): string {
  let value = String(raw ?? '');
  // Neutralize spreadsheet formula injection (=, +, -, @)
  const trimmedStart = value.trimStart();
  if (
    value.length > 0 &&
    (['=', '+', '-', '@'].includes(value[0]) ||
      ['=', '+', '-', '@'].includes(trimmedStart[0] ?? '') ||
      value[0] === '\t' ||
      value[0] === '\r')
  ) {
    value = "'" + value;
  }
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportItemsToCsv(items: AdminItem[]): void {
  const headers = [
    'ID',
    'Type',
    'Status',
    'Title',
    'Category',
    'Description',
    'Location',
    'Date',
    'Holding',
    'Place',
    'Department',
    'Name',
    'Email',
    'Phone',
    'Student ID',
    'Flags',
    'Likes',
    'Comments Count',
    'Photo URL',
    'Created At',
  ];

  const rows = items.map((item) => [
    item.id,
    item.type,
    item.status,
    item.title,
    item.category,
    item.description,
    item.location,
    item.date,
    item.holding,
    item.place,
    item.department,
    item.name,
    item.email,
    item.phone,
    item.studentId,
    item.flags,
    item.likes,
    item.comments.length,
    item.photo,
    item.createdAt,
  ]);

  const csvLines = [headers, ...rows]
    .map((line) => line.map(escapeCsvCell).join(','))
    .join('\r\n');

  const blob = new Blob(['\uFEFF' + csvLines], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `campus-lost-and-found-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
