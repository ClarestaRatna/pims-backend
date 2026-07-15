const convertedMonth = (monthNumber) => {
  const romawiNumber = [
    "I",
    "II",
    "III",
    "IV",
    "V",
    "VI",
    "VII",
    "VIII",
    "IX",
    "X",
    "XI",
    "XII",
  ];
  return romawiNumber[monthNumber - 1];
};
const generateTransactionID = (lastID, transactionType, transactionDate) => {
  const company = "JNJ";
  const date = new Date(transactionDate);
  const year = date.getFullYear();
  const month = convertedMonth(date.getMonth() + 1);

  if (!lastID) {
    return `001/${company}/${transactionType}/${month}/${year}`;
  }
  const parts = lastID.split("/");
  const currentNumber = parts[0];
  const lastMonth = parts[3];
  const lastYear = parts[4];

  let newNumber = 1;

  // jika bulan dan tahun masih sama -> lanjut pemonoran
  if (lastMonth === month && parseInt(lastYear) === year) {
    newNumber = parseInt(currentNumber) + 1;
  }
  const resultNumber = newNumber.toString().padStart(currentNumber.length, "0");
  return `${resultNumber}/${company}/${transactionType}/${month}/${year}`;
};
module.exports = { generateTransactionID, convertedMonth };

// untuk BE atur penomoron mundur
/**
SELECT st_id
FROM stock_transfer
WHERE
  EXTRACT(MONTH FROM transfer_date) = 3
  AND EXTRACT(YEAR FROM transfer_date) = 2025
ORDER BY st_id DESC
LIMIT 1;
 */
