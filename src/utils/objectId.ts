export const ObjectId = {
  generate: (): string => {
    const timestamp = Math.floor(new Date().getTime() / 1000)
      .toString(16)
      .padStart(8, "0");
    const machine = Math.floor(Math.random() * 16777215)
      .toString(16)
      .padStart(6, "0");
    const process = Math.floor(Math.random() * 65535)
      .toString(16)
      .padStart(4, "0");
    const increment = Math.floor(Math.random() * 16777215)
      .toString(16)
      .padStart(6, "0");
    return timestamp + machine + process + increment;
  },
  isValid: (id: string): boolean => {
    return /^[0-9a-fA-F]{24}$/.test(id);
  },
};
