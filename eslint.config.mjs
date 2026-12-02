import next from "eslint-config-next";

export default [
  ...next,
  { ignores: ["tu-lieu/**", ".next/**", "node_modules/**", "public/**"] },
];
