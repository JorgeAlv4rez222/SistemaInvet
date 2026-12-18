/**
 * Genera un archivo SQL con UPDATEs de cutcase y master
 * para todos los productos del archivo Excel maestro.
 *
 * Uso:
 *   node scripts/import-cutcase.mjs "C:\ruta\al\archivo.xlsx"
 */
import { readFileSync, writeFileSync } from 'fs'
import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const XLSX = require('xlsx')

const filePath = process.argv[2]
if (!filePath) {
  console.error('Uso: node scripts/import-cutcase.mjs "ruta/al/archivo.xlsx"')
  process.exit(1)
}

const workbook = XLSX.readFile(filePath)
const sheet    = workbook.Sheets[workbook.SheetNames[0]]
const rows     = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' })

// Saltar fila de encabezado (fila 1 = índice 0)
const dataRows = rows.slice(1)

function parsearNumero(val) {
  if (typeof val === 'number') return val
  const str = String(val).replace(/[^0-9]/g, '').trim()
  return str ? parseInt(str, 10) : null
}

const lineas = []
let ok = 0, skipped = 0

for (const row of dataRows) {
  const rawCodigo = String(row[0] ?? '').trim().toUpperCase()
  // Eliminar ceros a la izquierda en códigos puramente numéricos
  const codigo = /^\d+$/.test(rawCodigo) ? String(parseInt(rawCodigo, 10)) : rawCodigo
  const cutcase = parsearNumero(row[2])
  const masterRaw = parsearNumero(row[3])
  const master  = masterRaw ?? cutcase  // si master vacío, usa cutcase

  if (!codigo || cutcase === null) {
    skipped++
    continue
  }

  // Escapar comillas simples en el código (precaución)
  const codigoSafe = codigo.replace(/'/g, "''")
  lineas.push(`UPDATE productos SET cutcase = ${cutcase}, master = ${master} WHERE sku = '${codigoSafe}';`)
  ok++
}

const sql = `-- Generado por import-cutcase.mjs
-- ${ok} productos · ${skipped} filas omitidas
-- Ejecutar en Supabase SQL Editor

${lineas.join('\n')}
`

const outPath = 'scripts/cutcase-update.sql'
writeFileSync(outPath, sql, 'utf8')
console.log(`✓ ${ok} UPDATEs generados → ${outPath}`)
if (skipped > 0) console.log(`⚠ ${skipped} filas omitidas (código o valor vacío)`)
