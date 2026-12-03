// The one place that says which model is the default and how a text names the model that runs. Pure, no imports: the backend (the
// settings, the run status) and the page (its first progress line, the trust strip and the footer) both bundle it.
// The default keeps the name the page shipped with; another model is named by its id without the vendor prefix.
export const DEFAULT_MODEL = 'nvidia/nemotron-3-super-120b-a12b';

export const modelName = (model) => (model === DEFAULT_MODEL ? 'Nemotron' : String(model).split('/').filter(Boolean).pop() || String(model));
