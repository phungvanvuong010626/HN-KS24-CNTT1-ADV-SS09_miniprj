// Sổ chi tiêu cá nhân. Chạy: node src/app.js <lệnh> [tham số]
// Hợp đồng các lệnh (kết quả in ra, câu lỗi, mã thoát): docs/contract.md.
const USAGE = [
  'Cách dùng:',
  '  node src/app.js add <ngày> <số tiền> <mã danh mục> [ghi chú]   ghi một khoản chi',
  '  node src/app.js list [YYYY-MM]                                 các khoản chi của tháng',
  '  node src/app.js total [YYYY-MM]                                tổng theo danh mục so với hạn mức',
  '  node src/app.js delete <mã khoản chi>                          xóa một khoản chi của tháng này',
  '  node src/app.js remain [mã danh mục]                           số tiền còn được tiêu tháng này',
];

const { readData, writeData } = require('./store');
const { today, isDate, addDays, daysBetween, formatDate } = require('./dates');
const { formatNumber, formatMoney } = require('./format');

// parseMonth('2026-11') -> { month: '2026-11' }; parseMonth('12-2026') -> { error: 'Tháng không hợp lệ: 12-2026' }.
// Không có arg thì lấy tháng của hôm nay.
function parseMonth(arg) {
  if (arg === undefined) return { month: today().slice(0, 7) };
  if (/^\d{4}-\d{2}$/.test(arg) && isDate(arg + '-01')) return { month: arg };
  return { error: `Tháng không hợp lệ: ${arg}` };
}

// Tìm danh mục theo mã gõ vào: bỏ khoảng trắng hai đầu, không phân biệt hoa thường. Không có thì undefined.
function findCategory(categories, input) {
  const key = String(input).trim().toLowerCase();
  return categories.find((c) => c.code.toLowerCase() === key);
}

// list [YYYY-MM]: các khoản chi của một tháng (hợp đồng mục 3.2).
function list(args) {
  const parsed = parseMonth(args[0]);
  if (parsed.error) return { code: 1, errors: [parsed.error] };
  const { month } = parsed;

  const categories = readData('categories');
  const items = readData('transactions')
    .filter((t) => t.date.slice(0, 7) === month)
    .sort((a, b) => (a.date === b.date ? a.code.localeCompare(b.code) : a.date.localeCompare(b.date)));

  if (items.length === 0) {
    const [year, mm] = month.split('-');
    return { code: 0, lines: [`Tháng ${mm}/${year} chưa có khoản chi nào`] };
  }

  const lines = items.map((t) => {
    const category = findCategory(categories, t.category);
    const name = category ? category.name : t.category;
    const ddmm = formatDate(t.date).slice(0, 5);
    return `${t.code} | ${ddmm} | ${name} | ${formatMoney(t.amount)} | ${t.note || '-'}`;
  });
  const sum = items.reduce((acc, t) => acc + t.amount, 0);
  lines.push(`Tổng: ${formatMoney(sum)} (${items.length} khoản)`);
  return { code: 0, lines };
}

// total [YYYY-MM]: tổng theo danh mục so với hạn mức (hợp đồng mục 3.3).
function total(args) {
  const parsed = parseMonth(args[0]);
  if (parsed.error) return { code: 1, errors: [parsed.error] };
  const { month } = parsed;

  const categories = readData('categories');
  const items = readData('transactions').filter((t) => t.date.slice(0, 7) === month);

  const lines = categories.map((c) => {
    const spent = items
      .filter((t) => String(t.category).trim().toLowerCase() === c.code.toLowerCase())
      .reduce((acc, t) => acc + t.amount, 0);
    // Nhân 100 trước để 107,5 không bị sai số rồi làm tròn lên 108.
    const percent = Math.round((spent * 100) / c.limit);
    const over = spent > c.limit ? ' vượt hạn mức' : '';
    return `${c.name}: ${formatNumber(spent)} / ${formatMoney(c.limit)} (${percent}%)${over}`;
  });
  const sum = items.reduce((acc, t) => acc + t.amount, 0);
  lines.push(`Tổng: ${formatMoney(sum)}`);
  return { code: 0, lines };
}

// add <ngày> <số tiền> <mã danh mục> [ghi chú]: ghi một khoản chi (hợp đồng mục 3.1).
function add(args) {
  if (args.length < 3) {
    return { code: 1, errors: ['Cách dùng: node src/app.js add <ngày> <số tiền> <mã danh mục> [ghi chú]'] };
  }
  const [date, amountText, categoryInput, ...noteWords] = args;
  if (!isDate(date)) return { code: 1, errors: [`Ngày không hợp lệ: ${date}`] };
  if (date > today()) return { code: 1, errors: [`Không ghi khoản chi cho ngày sau hôm nay: ${formatDate(date)}`] };
  if (!/^\d+$/.test(amountText) || Number(amountText) === 0) {
    return { code: 1, errors: [`Số tiền không hợp lệ: ${amountText}`] };
  }
  const category = findCategory(readData('categories'), categoryInput);
  if (!category) return { code: 1, errors: [`Không có danh mục ${String(categoryInput).trim()}`] };

  const transactions = readData('transactions');
  const maxNumber = transactions.reduce((max, t) => {
    const m = /^GD(\d+)$/i.exec(String(t.code));
    return m ? Math.max(max, Number(m[1])) : max;
  }, 0);
  const code = 'GD' + String(maxNumber + 1).padStart(3, '0');
  const amount = Number(amountText);
  transactions.push({ code, date, amount, category: category.code, note: noteWords.join(' ') });
  writeData('transactions', transactions);
  return { code: 0, lines: [`Đã thêm ${code}: ${formatDate(date)}, ${category.name}, ${formatMoney(amount)}`] };
}

// delete <mã khoản chi>: xóa một khoản chi của tháng này (hợp đồng mục 3.4).
// Tên hàm là remove vì delete là từ khóa của JavaScript.
function remove(args) {
  if (args.length < 1) return { code: 1, errors: ['Cách dùng: node src/app.js delete <mã khoản chi>'] };
  const input = String(args[0]).trim();
  const transactions = readData('transactions');
  const index = transactions.findIndex((t) => String(t.code).toLowerCase() === input.toLowerCase());
  if (index === -1) return { code: 1, errors: [`Không có khoản chi ${input}`] };

  const item = transactions[index];
  const itemMonth = item.date.slice(0, 7);
  if (itemMonth !== today().slice(0, 7)) {
    const [year, mm] = itemMonth.split('-');
    return { code: 1, errors: [`Không xóa được ${item.code}: khoản chi tháng ${mm}/${year} đã chốt`] };
  }

  transactions.splice(index, 1);
  writeData('transactions', transactions);
  return { code: 0, lines: [`Đã xóa ${item.code}`] };
}

// Một dòng của remain: còn tiền thì in còn lại và mỗi ngày (làm tròn xuống tới nghìn đồng), vượt thì in số vượt.
function remainLine(label, limit, spent, daysLeft) {
  if (spent > limit) return `${label}: đã vượt ${formatMoney(spent - limit)}`;
  const left = limit - spent;
  const perDay = Math.floor(left / daysLeft / 1000) * 1000;
  return `${label}: còn ${formatMoney(left)}, ${formatMoney(perDay)}/ngày`;
}

// remain [mã danh mục]: số tiền còn được tiêu tháng này (spec docs/specs/expenses.md).
function remain(args) {
  if (args.length > 1) return { code: 1, errors: ['Cách dùng: node src/app.js remain [mã danh mục]'] };
  const categories = readData('categories');
  let only;
  if (args.length === 1) {
    only = findCategory(categories, args[0]);
    if (!only) return { code: 1, errors: [`Không có danh mục ${String(args[0]).trim()}`] };
  }

  const now = today();
  const month = now.slice(0, 7);
  // Một ngày chắc chắn ở tháng sau, lấy ngày 01 của tháng đó rồi lùi một ngày.
  const nextMonthFirst = addDays(month + '-28', 4).slice(0, 7) + '-01';
  const lastDay = addDays(nextMonthFirst, -1);
  const daysLeft = daysBetween(now, lastDay) + 1;

  const items = readData('transactions').filter((t) => t.date.slice(0, 7) === month);
  const spentOf = (c) =>
    items
      .filter((t) => String(t.category).trim().toLowerCase() === c.code.toLowerCase())
      .reduce((acc, t) => acc + t.amount, 0);

  const lines = [`Còn ${daysLeft} ngày đến hết ${formatDate(lastDay)}`];
  if (only) {
    lines.push(remainLine(only.name, only.limit, spentOf(only), daysLeft));
    return { code: 0, lines };
  }
  let totalLimit = 0;
  for (const c of categories) {
    totalLimit += c.limit;
    lines.push(remainLine(c.name, c.limit, spentOf(c), daysLeft));
  }
  const allSpent = items.reduce((acc, t) => acc + t.amount, 0);
  lines.push(remainLine('Cả tháng', totalLimit, allSpent, daysLeft));
  return { code: 0, lines };
}

const COMMANDS = { add, list, total, delete: remove, remain };

// Chạy một lệnh. params: mảng chữ sau "node src/app.js", ví dụ ['list', '2026-12'].
// Trả { code: mã thoát, lines: các dòng in ra màn hình (console.log), errors: các dòng báo lỗi (console.error) }.
function run(params) {
  const [name, ...args] = params;
  const command = Object.prototype.hasOwnProperty.call(COMMANDS, name) ? COMMANDS[name] : undefined;
  if (!command) return { code: 1, errors: USAGE };
  return command(args);
}

if (require.main === module) {
  const result = run(process.argv.slice(2));
  if (result.lines) console.log(result.lines.join('\n'));
  if (result.errors) console.error(result.errors.join('\n'));
  process.exitCode = result.code;
}

module.exports = { run, USAGE };
