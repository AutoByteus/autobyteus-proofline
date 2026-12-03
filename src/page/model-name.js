// How the page names the model that runs. The default model keeps the name the page shipped with; another model is named by its id
// without the vendor prefix. src/backend/settings.js says the same for the status texts (test/model-name.test.js keeps the two equal).
export const DEFAULT_MODEL = 'nvidia/nemotron-3-super-120b-a12b';

export const modelName = (model) => (model === DEFAULT_MODEL ? 'Nemotron' : String(model).split('/').filter(Boolean).pop() || String(model));
