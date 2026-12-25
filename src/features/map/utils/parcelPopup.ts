type ParcelProperties = Record<string, unknown>;

const firstOf = (props: ParcelProperties, names: readonly string[]): string | undefined => {
  const found = names.map((name) => props[name]).find((value) => value !== undefined && value !== null && value !== '' && value !== 0);
  return found === undefined ? undefined : String(found);
};

/** INSPIRE and the national cadastres each name these facts their own way. */
export const parcelFacts = (props: ParcelProperties): Array<[string, string]> => {
  const area = Number(firstOf(props, ['areaValue', 'area', 'AREA', 'Area', 'surface', 'SURFACE']));
  const rows: Array<[string, string | undefined]> = [
    ['ID', firstOf(props, ['nationalCadastralReference', 'inspireId', 'id', 'ID', 'gml_id', 'PARCEL_ID', 'parcel_id']) ?? 'N/A'],
    ['Area', Number.isFinite(area) && area > 0 ? `${area.toLocaleString()} m²` : undefined],
    ['Label', firstOf(props, ['label', 'LABEL', 'name', 'NAME'])],
    ['Municipality', firstOf(props, ['administrativeUnit', 'municipality', 'MUNICIPALITY', 'KO_NAME', 'cadastralZoning'])],
  ];
  return rows.filter((row): row is [string, string] => row[1] !== undefined);
};

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

/**
 * The bubble over a clicked parcel. The facts come from another server, so
 * they go in as text and the button gets a listener: nothing in them can
 * become a tag or a script.
 */
export const parcelPopup = (props: ParcelProperties): HTMLElement => {
  const popup = el('div', 'p-2 min-w-[180px]');
  const facts = el('div', 'space-y-1 text-sm');
  for (const [name, value] of parcelFacts(props)) {
    const row = el('div', '');
    row.append(el('strong', '', `${name}:`), ` ${value}`);
    facts.append(row);
  }
  const select = el('button', 'mt-2 w-full bg-blue-600 text-white py-1 px-3 rounded hover:bg-blue-700 text-sm', 'Select Parcel');
  select.type = 'button';
  select.addEventListener('click', (event) => {
    event.stopPropagation();
    window.dispatchEvent(new CustomEvent('parcel-details', { detail: props }));
  });
  popup.append(el('h3', 'font-bold text-base mb-2', 'Cadastre Parcel'), facts, select);
  return popup;
};
