const generateID = (lastID, prefixDefault) => {
  // mulai dari 001 saat belum ada ID
  if (!lastID) {
    return `${prefixDefault}-001`;
  }

  // dipisahkan berdasarkan "-"
  const parts = lastID.split("-");
  // ambil angka terakhir
  const lastNumber = parts[parts.length - 1];
  const newNumbering = parseInt(lastNumber) + 1;
  // padStart menambah "0" di depan
  // "2".padStart(3, "0") <- buat string sepanjang 3 karakter dengan tambahkan 0 di depan, jadi "002"
  const result = newNumbering.toString().padStart(lastNumber.length, "0");
  return `${prefixDefault}-${result}`; // "BR" + "002" -> BR-002
};
module.exports = generateID;
