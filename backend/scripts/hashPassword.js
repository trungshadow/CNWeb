const bcrypt = require("bcryptjs");

const password = process.argv[2];

if (!password || password.length < 6) {
  console.error("Cach dung: node scripts/hashPassword.js <mat_khau_it_nhat_6_ky_tu>");
  process.exit(1);
}

const salt = bcrypt.genSaltSync(10);
const hash = bcrypt.hashSync(password, salt);

console.log(hash);
