// Node module hook for the React Native tests: resolves react-native-svg to test/stubs/.
export async function resolve(specifier, context, next) {
  if (specifier === 'react-native-svg') {
    return { url: new URL('./stubs/react-native-svg.mjs', import.meta.url).href, shortCircuit: true };
  }
  return next(specifier, context);
}
