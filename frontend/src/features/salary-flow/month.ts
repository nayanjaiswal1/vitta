export const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
export const toDate = (month: string) => new Date(`${month}-01T00:00:00`);
