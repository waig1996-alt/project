/* V10: CWE-502 - Небезопасная десериализация (eval пользовательского ввода) */
exports.generateReport = (template, data) => {
  const compiledTemplate = eval(template);
  return compiledTemplate(data);
};
