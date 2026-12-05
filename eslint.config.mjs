import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypeScript from 'eslint-config-next/typescript';

const configuration = [...nextVitals, ...nextTypeScript];
export default configuration;
