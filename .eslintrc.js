module.exports = {
  root: true,
  extends: '@react-native',
  rules: {
    // React Navigation header buttons are passed as functions in
    // navigation.setOptions({ headerLeft: () => <... /> }); that's the
    // documented pattern, so allow components created as props.
    'react/no-unstable-nested-components': ['warn', { allowAsProps: true }],
  },
};
