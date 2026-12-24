import { LogBox } from 'react-native';

// Two files of the shared package name each other's types; the notice would lie over every picture taken while building.
if (__DEV__) LogBox.ignoreLogs(['Require cycle:']);
