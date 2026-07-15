const generateID = (lastID, prefixDefault) => {
  // jika datanya belum ada
  if (!lastID) {
    return `${prefixDefault}-001`;
  }
  // dipisahkan berdasarkan "-"
  const parts = lastID.split("-");
  // ambil angka terakhir
  const lastNumber = parts[parts.length - 1];
  const newNumbering = parseInt(lastNumber) + 1;
  const result = newNumbering.toString().padStart(lastNumber.length, "0"); // "2".padStart(3, "0") <- buat string sepanjang 3 karakter dengan tambahkan 0 di depan, jadi "002"
  return `${prefixDefault}-${result}`; // BR- + "002" -> BR-002
};
module.exports = generateID;

/*
!lastID <- belum ada ID yang tercatat

1. BR-001 pecah menjadi ["BR", "001"]
2. ambil bagian terakhir -> "001"
*/
