// Fillable forms for departments that have their own Forms tab, keyed by the slug in
// session/departmentRoles.js. A department listed here gets a Forms item in its top bar and a
// page at /<slug>/forms. The templates are the same ones Admin's forms use (admin/data/forms/).
import { IRF } from '../../admin/data/forms/irf.js'
import { LOSS_CELLPHONE, LOSS_PASSPORT } from '../../admin/data/forms/lossReports.js'

export const DEPARTMENT_FORMS = {
  inves: {
    categories: ['Blotter excerpts', 'Reports'],
    templates: [LOSS_PASSPORT, LOSS_CELLPHONE, IRF],
  },
}
