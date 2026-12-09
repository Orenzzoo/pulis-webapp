// Fillable forms, built from the sample formats the admin office handed over (Nov 2026).
// Each template lists its input fields and lays out the PDF as blocks (see utils/pdf.js and
// utils/pdfBoxes.js). The templates themselves live in data/forms/, one file per group.
//
// Field types: text, textarea, date, datetime-local, select (needs `options`), table (needs
// `columns`, see forms/shared.js), and section (a heading in the fill-in form, no value).
// `required` defaults to false; `today` prefills a date; `default` prefills any other value.
//
// Template keys: id, name, description, category, docType, fields, title(v), refNo(v)?,
// validate(v)?, blocks(v), plus the PDF options font, margin, border and letterhead.
// Keep formCatalog.js in sync when adding or editing forms (verified by tests/formCatalog.test.js).
import { DEED_OF_SALE_FIREARM } from './forms/deedOfSale.js'
import { IRF } from './forms/irf.js'
import { LETTER_TEMPLATES } from './forms/letters.js'
import { INTEGRITY_PLEDGE, PRBS } from './forms/personnel.js'
import { PCOPERF } from './forms/pcoperf.js'
import { PPF } from './forms/ppf.js'
import { REPORT_TEMPLATES } from './forms/reports.js'
import { SALN } from './forms/saln.js'

export const FORM_CATEGORIES = ['Reports', 'Personnel', 'Memos and letters', 'Legal documents']

export const FORM_TEMPLATES = [
  ...REPORT_TEMPLATES,
  IRF,
  PPF,
  PCOPERF,
  SALN,
  PRBS,
  INTEGRITY_PLEDGE,
  ...LETTER_TEMPLATES,
  DEED_OF_SALE_FIREARM,
]
