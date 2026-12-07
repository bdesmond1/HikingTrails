// Jest uses this instead of the native Picker. Renders a plain View so tests
// can read `selectedValue` and call `onValueChange` directly.
const React = require('react');
const { View } = require('react-native');

function Picker({ children, ...props }) {
  return React.createElement(View, props, children);
}
Picker.Item = function PickerItem(props) {
  return React.createElement(View, props);
};

module.exports = { Picker };
