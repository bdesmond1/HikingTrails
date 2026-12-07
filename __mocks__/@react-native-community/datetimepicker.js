// Jest uses this instead of the native date picker.
const React = require('react');
const { View } = require('react-native');

function DateTimePicker(props) {
  return React.createElement(View, props);
}

module.exports = {
  __esModule: true,
  default: DateTimePicker,
  DateTimePickerAndroid: { open: jest.fn(), dismiss: jest.fn() },
};
