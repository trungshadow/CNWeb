const path = require("path");
const XLSX = require("xlsx");
const { sql, getPool, getSchemaFeatures } = require("../config/database");
const {
  toPositiveInt,
  toNonNegativeNumber,
  sanitizeImageUrl,
} = require("../utils/validators");

const ALLOWED_EXTENSIONS = new Set([".xlsx", ".xls", ".csv"]);

function normalizeHeader(raw) {
  return String(raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const COLUMN_ALIASES = {
  tensach: "tenSach",
  title: "tenSach",
  ten: "tenSach",
  booktitle: "tenSach",

  tacgia: "tacGia",
  author: "tacGia",

  nhaxuatban: "nhaXuatBan",
  nxb: "nhaXuatBan",
  publisher: "nhaXuatBan",

  namxuatban: "namXuatBan",
  namxb: "namXuatBan",
  year: "namXuatBan",
  publishyear: "namXuatBan",

  giaban: "giaBan",
  gia: "giaBan",
  price: "giaBan",

  giagoc: "giaGoc",
  originalprice: "giaGoc",

  soluongton: "soLuongTon",
  soluong: "soLuongTon",
  tonkho: "soLuongTon",
  stock: "soLuongTon",
  quantity: "soLuongTon",

  madanhmuc: "maDanhMuc",
  categoryid: "maDanhMuc",

  tendanhmuc: "tenDanhMuc",
  danhmuc: "tenDanhMuc",
  category: "tenDanhMuc",

  hinhanh: "hinhAnh",
  anh: "hinhAnh",
  image: "hinhAnh",
  imageurl: "hinhAnh",

  mota: "moTa",
  description: "moTa",

  lanoibat: "laNoiBat",
  noibat: "laNoiBat",
  featured: "laNoiBat",

  lasachgiangsinh: "laSachGiangSinh",
  giangsinh: "laSachGiangSinh",
  christmas: "laSachGiangSinh",
};

function parseBool(value) {
  if (typeof value === "boolean") return value;
  const normalized = normalizeHeader(value);
  return ["1", "true", "yes", "co", "x"].includes(normalized);
}

function parseNumber(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : NaN;
  }
  const cleaned = String(value)
    .trim()
    .replace(/\s+/g, "")
    .replace(/₫|vnd|đ/gi, "")
    .replace(/,/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

function parseWorksheetRows(buffer, originalName) {
  const ext = path.extname(String(originalName || "")).toLowerCase();
  let workbook;

  if (ext === ".csv") {
    const csvText = buffer.toString("utf8").replace(/^\uFEFF/, "");
    workbook = XLSX.read(csvText, { type: "string", raw: false });
  } else {
    workbook = XLSX.read(buffer, { type: "buffer", raw: false });
  }

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return { error: "File không có trang dữ liệu (sheet) nào." };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: "",
    blankrows: false,
  });

  if (matrix.length < 2) {
    return {
      error: "File phải có ít nhất 1 dòng tiêu đề và 1 dòng dữ liệu sách.",
    };
  }

  const rawHeaders = matrix[0];
  const mappedHeaders = rawHeaders.map((h) => {
    const norm = normalizeHeader(h);
    return COLUMN_ALIASES[norm] || null;
  });

  const presentFields = new Set(mappedHeaders.filter(Boolean));
  const missingRequired = [];
  if (!presentFields.has("tenSach")) missingRequired.push("TenSach");
  if (!presentFields.has("tacGia")) missingRequired.push("TacGia");
  if (!presentFields.has("giaBan")) missingRequired.push("GiaBan");
  if (!presentFields.has("maDanhMuc") && !presentFields.has("tenDanhMuc")) {
    missingRequired.push("MaDanhMuc (hoặc TenDanhMuc)");
  }

  if (missingRequired.length > 0) {
    return {
      error: `Thiếu cột bắt buộc: ${missingRequired.join(", ")}. Vui lòng tải file mẫu để đối chiếu.`,
    };
  }

  const rows = [];
  for (let i = 1; i < matrix.length; i += 1) {
    const values = matrix[i];
    const hasAnyValue = values.some((v) => String(v ?? "").trim() !== "");
    if (!hasAnyValue) continue;

    const record = {};
    mappedHeaders.forEach((field, colIdx) => {
      if (field) {
        record[field] = values[colIdx];
      }
    });
    rows.push({ excelRow: i + 1, raw: record });
  }

  if (rows.length === 0) {
    return { error: "Không tìm thấy dòng dữ liệu hợp lệ nào trong file." };
  }

  if (rows.length > 500) {
    return { error: "Mỗi lần chỉ hỗ trợ nhập tối đa 500 dòng sách." };
  }

  return { rows };
}

async function downloadBooksTemplate(_req, res, next) {
  try {
    const pool = await getPool();
    const catRes = await pool.request().query(`
      SELECT MaDanhMuc, TenDanhMuc
      FROM dbo.DanhMuc
      WHERE TrangThai = 1
      ORDER BY MaDanhMuc ASC
    `);
    const categories = catRes.recordset || [];
    const sampleCat = categories[0] || { MaDanhMuc: 1, TenDanhMuc: "Cong nghe thong tin" };

    const sampleSheetData = [
      [
        "TenSach",
        "TacGia",
        "NhaXuatBan",
        "NamXuatBan",
        "GiaBan",
        "SoLuongTon",
        "MaDanhMuc",
        "TenDanhMuc",
        "HinhAnh",
        "MoTa",
        "GiaGoc",
        "LaNoiBat",
        "LaSachGiangSinh",
      ],
      [
        "Clean Architecture Tieng Viet",
        "Robert C. Martin",
        "NXB Thong tin va Truyen thong",
        2026,
        245000,
        15,
        sampleCat.MaDanhMuc,
        sampleCat.TenDanhMuc,
        "/images/reactjs-co-ban.jpg",
        "Huong dan thiet ke kien truc phan mem ben vung va de bao tri.",
        290000,
        1,
        1,
      ],
    ];

    const guideSheetData = [
      ["MaDanhMuc", "TenDanhMuc (đang hoạt động)"],
      ...categories.map((c) => [c.MaDanhMuc, c.TenDanhMuc]),
      [],
      ["Lưu ý", "Các cột bắt buộc: TenSach, TacGia, GiaBan, MaDanhMuc (hoặc TenDanhMuc)."],
      ["Giá trị boolean", "LaNoiBat và LaSachGiangSinh nhập 1/0 hoặc Co/Khong."],
      ["Giới hạn", "Tối đa 500 dòng sách và dung lượng file tối đa 5MB (.xlsx, .xls, .csv)."],
    ];

    const wb = XLSX.utils.book_new();
    const wsData = XLSX.utils.aoa_to_sheet(sampleSheetData);
    wsData["!cols"] = [
      { wch: 30 },
      { wch: 22 },
      { wch: 26 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 22 },
      { wch: 28 },
      { wch: 42 },
      { wch: 12 },
      { wch: 10 },
      { wch: 16 },
    ];
    XLSX.utils.book_append_sheet(wb, wsData, "Sach");

    const wsGuide = XLSX.utils.aoa_to_sheet(guideSheetData);
    wsGuide["!cols"] = [{ wch: 18 }, { wch: 60 }];
    XLSX.utils.book_append_sheet(wb, wsGuide, "HuongDan");

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="mau-nhap-sach-christmas-2026.xlsx"'
    );
    return res.send(buffer);
  } catch (err) {
    return next(err);
  }
}

async function importBooksFromFile(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng chọn file Excel (.xlsx, .xls) hoặc CSV (.csv) để tải lên.",
      });
    }

    const ext = path.extname(String(req.file.originalname || "")).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return res.status(400).json({
        success: false,
        message: "Định dạng file không được hỗ trợ. Chỉ chấp nhận .xlsx, .xls hoặc .csv.",
      });
    }

    const parsed = parseWorksheetRows(req.file.buffer, req.file.originalname);
    if (parsed.error) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
      });
    }

    const mode = String(req.query.mode || "import").toLowerCase();
    const isPreview = mode === "preview";

    const pool = await getPool();
    const features = await getSchemaFeatures();

    const [catRes, existingBooksRes] = await Promise.all([
      pool.request().query(`
        SELECT MaDanhMuc, TenDanhMuc
        FROM dbo.DanhMuc
        WHERE TrangThai = 1
      `),
      pool.request().query(`
        SELECT TenSach, TacGia FROM dbo.Sach
      `),
    ]);

    const catById = new Map();
    const catByName = new Map();
    catRes.recordset.forEach((c) => {
      catById.set(Number(c.MaDanhMuc), c);
      catByName.set(normalizeHeader(c.TenDanhMuc), c);
    });

    const existingKeys = new Set(
      existingBooksRes.recordset.map(
        (b) => `${normalizeHeader(b.TenSach)}::${normalizeHeader(b.TacGia)}`
      )
    );
    const seenInFile = new Set();

    const validRows = [];
    const errors = [];
    const warnings = [];

    for (const item of parsed.rows) {
      const r = item.raw;
      const rowErrors = [];

      const tenSach = String(r.tenSach || "").trim();
      const tacGia = String(r.tacGia || "").trim();
      const nhaXuatBan = String(r.nhaXuatBan || "").trim() || null;
      const moTa = String(r.moTa || "").trim() || null;
      const hinhAnhRaw = String(r.hinhAnh || "").trim();
      const hinhAnh = hinhAnhRaw ? sanitizeImageUrl(hinhAnhRaw) : null;

      if (!tenSach) rowErrors.push("Thiếu TenSach");
      if (tenSach.length > 200) rowErrors.push("TenSach vượt quá 200 ký tự");
      if (!tacGia) rowErrors.push("Thiếu TacGia");
      if (tacGia.length > 150) rowErrors.push("TacGia vượt quá 150 ký tự");

      const giaBanNum = parseNumber(r.giaBan);
      if (giaBanNum === null || Number.isNaN(giaBanNum) || giaBanNum < 0) {
        rowErrors.push("GiaBan phải là số >= 0");
      }

      let giaGoc = null;
      if (r.giaGoc !== undefined && String(r.giaGoc).trim() !== "") {
        const gg = parseNumber(r.giaGoc);
        if (Number.isNaN(gg) || gg < 0) {
          rowErrors.push("GiaGoc phải là số >= 0");
        } else if (!Number.isNaN(giaBanNum) && giaBanNum !== null && gg < giaBanNum) {
          rowErrors.push("GiaGoc phải lớn hơn hoặc bằng GiaBan");
        } else {
          giaGoc = gg;
        }
      }

      let soLuongTon = 0;
      if (r.soLuongTon !== undefined && String(r.soLuongTon).trim() !== "") {
        const qty = parseNumber(r.soLuongTon);
        if (Number.isNaN(qty) || !Number.isInteger(qty) || qty < 0) {
          rowErrors.push("SoLuongTon phải là số nguyên >= 0");
        } else {
          soLuongTon = qty;
        }
      }

      let namXuatBan = null;
      if (r.namXuatBan !== undefined && String(r.namXuatBan).trim() !== "") {
        const yr = parseNumber(r.namXuatBan);
        if (Number.isNaN(yr) || !Number.isInteger(yr) || yr < 1000 || yr > 2100) {
          rowErrors.push("NamXuatBan phải trong khoảng 1000–2100");
        } else {
          namXuatBan = yr;
        }
      }

      if (hinhAnhRaw && !hinhAnh) {
        rowErrors.push("HinhAnh phải bắt đầu bằng /, http:// hoặc https://");
      }

      let matchedCategory = null;
      if (r.maDanhMuc !== undefined && String(r.maDanhMuc).trim() !== "") {
        const catId = toPositiveInt(r.maDanhMuc, null);
        if (catId && catById.has(catId)) {
          matchedCategory = catById.get(catId);
        }
      }
      if (!matchedCategory && r.tenDanhMuc !== undefined && String(r.tenDanhMuc).trim() !== "") {
        matchedCategory = catByName.get(normalizeHeader(r.tenDanhMuc)) || null;
      }
      if (!matchedCategory) {
        rowErrors.push("MaDanhMuc/TenDanhMuc không tồn tại hoặc đã ngừng hoạt động");
      }

      const dupKey = `${normalizeHeader(tenSach)}::${normalizeHeader(tacGia)}`;
      if (tenSach && tacGia) {
        if (seenInFile.has(dupKey)) {
          rowErrors.push("Trùng tên sách & tác giả ngay trong file");
        } else if (existingKeys.has(dupKey)) {
          warnings.push({
            row: item.excelRow,
            tenSach,
            message: "Sách cùng tên & tác giả đã có trong database (sẽ bỏ qua khi nhập).",
          });
          rowErrors.push("Đã tồn tại sách cùng tên và tác giả trong database");
        }
        seenInFile.add(dupKey);
      }

      if (rowErrors.length > 0) {
        errors.push({
          row: item.excelRow,
          tenSach: tenSach || "(trống)",
          messages: rowErrors,
        });
      } else {
        validRows.push({
          row: item.excelRow,
          tenSach,
          tacGia,
          nhaXuatBan,
          namXuatBan,
          giaBan: Number(giaBanNum),
          giaGoc,
          soLuongTon,
          hinhAnh,
          moTa,
          maDanhMuc: matchedCategory.MaDanhMuc,
          tenDanhMuc: matchedCategory.TenDanhMuc,
          laNoiBat: parseBool(r.laNoiBat),
          laSachGiangSinh: parseBool(r.laSachGiangSinh),
        });
      }
    }

    if (isPreview) {
      return res.json({
        success: true,
        mode: "preview",
        fileName: req.file.originalname,
        totalRows: parsed.rows.length,
        validCount: validRows.length,
        errorCount: errors.length,
        preview: validRows.slice(0, 50),
        errors,
        warnings,
        schemaFeatures: features,
      });
    }

    if (validRows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Không có dòng dữ liệu hợp lệ nào để nhập vào SQL Server.",
        totalRows: parsed.rows.length,
        validCount: 0,
        errorCount: errors.length,
        errors,
        warnings,
      });
    }

    // Nhap du lieu hop le trong 1 SQL Server transaction an toan
    const tx = new sql.Transaction(pool);
    const insertedBooks = [];

    await tx.begin();
    try {
      for (const b of validRows) {
        const reqInsert = new sql.Request(tx)
          .input("TenSach", sql.NVarChar(200), b.tenSach)
          .input("TacGia", sql.NVarChar(150), b.tacGia)
          .input("NhaXuatBan", sql.NVarChar(150), b.nhaXuatBan)
          .input("NamXuatBan", sql.Int, b.namXuatBan)
          .input("GiaBan", sql.Decimal(18, 2), toNonNegativeNumber(b.giaBan, 0))
          .input("SoLuongTon", sql.Int, b.soLuongTon)
          .input("HinhAnh", sql.NVarChar(500), b.hinhAnh)
          .input("MoTa", sql.NVarChar(sql.MAX), b.moTa)
          .input("MaDanhMuc", sql.Int, b.maDanhMuc);

        let extraCols = "";
        let extraVals = "";
        if (features.hasGiaGoc) {
          reqInsert.input("GiaGoc", sql.Decimal(18, 2), b.giaGoc);
          extraCols += ", GiaGoc";
          extraVals += ", @GiaGoc";
        }
        if (features.hasLaNoiBat) {
          reqInsert.input("LaNoiBat", sql.Bit, b.laNoiBat ? 1 : 0);
          extraCols += ", LaNoiBat";
          extraVals += ", @LaNoiBat";
        }
        if (features.hasLaSachGiangSinh) {
          reqInsert.input("LaSachGiangSinh", sql.Bit, b.laSachGiangSinh ? 1 : 0);
          extraCols += ", LaSachGiangSinh";
          extraVals += ", @LaSachGiangSinh";
        }

        const insertRes = await reqInsert.query(`
          INSERT INTO dbo.Sach
            (TenSach, TacGia, NhaXuatBan, NamXuatBan, GiaBan, SoLuongTon, HinhAnh, MoTa, MaDanhMuc${extraCols})
          OUTPUT INSERTED.MaSach, INSERTED.TenSach
          VALUES
            (@TenSach, @TacGia, @NhaXuatBan, @NamXuatBan, @GiaBan, @SoLuongTon, @HinhAnh, @MoTa, @MaDanhMuc${extraVals})
        `);

        insertedBooks.push({
          row: b.row,
          maSach: insertRes.recordset[0].MaSach,
          tenSach: insertRes.recordset[0].TenSach,
        });
      }

      await tx.commit();
    } catch (txErr) {
      await tx.rollback();
      throw txErr;
    }

    return res.status(201).json({
      success: true,
      mode: "import",
      fileName: req.file.originalname,
      message:
        errors.length > 0
          ? `Đã nhập thành công ${insertedBooks.length} sách vào SQL Server (bỏ qua ${errors.length} dòng lỗi).`
          : `Đã nhập thành công ${insertedBooks.length} sách vào SQL Server!`,
      totalRows: parsed.rows.length,
      importedCount: insertedBooks.length,
      errorCount: errors.length,
      insertedBooks,
      errors,
      warnings,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  downloadBooksTemplate,
  importBooksFromFile,
};
