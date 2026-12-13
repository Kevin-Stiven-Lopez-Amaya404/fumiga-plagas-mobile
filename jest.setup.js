// La librería del teclado es nativa: en Jest se usa su mock oficial.
jest.mock('react-native-keyboard-controller', () => require('react-native-keyboard-controller/jest'))
