// In số tiền. formatNumber(1510000) -> '1.510.000'; formatMoney(1510000) -> '1.510.000 đ'.

function formatNumber(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function formatMoney(n) {
  return formatNumber(n) + ' đ';
}

module.exports = { formatNumber, formatMoney };
