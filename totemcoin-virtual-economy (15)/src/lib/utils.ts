export const parseWager = (val: string | number): number => {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  
  let parsedStr = val.toLowerCase().replace(/,/g, '').trim();
  let multiplier = 1;
  
  if (parsedStr.endsWith('k')) {
    multiplier = 1e3;
    parsedStr = parsedStr.slice(0, -1);
  } else if (parsedStr.endsWith('m')) {
    multiplier = 1e6;
    parsedStr = parsedStr.slice(0, -1);
  } else if (parsedStr.endsWith('b')) {
    multiplier = 1e9;
    parsedStr = parsedStr.slice(0, -1);
  }

  const amount = parseFloat(parsedStr) * multiplier;
  return isNaN(amount) ? 0 : amount;
};
