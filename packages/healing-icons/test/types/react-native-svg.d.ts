// Minimal stand-in for react-native-svg's types (the real package pulls in react-native).
declare module "react-native-svg" {
  import type { Component } from "react";

  export interface SvgProps {
    width?: number | string;
    height?: number | string;
    viewBox?: string;
    color?: string;
    fill?: string;
    strokeWidth?: number | string;
    opacity?: number | string;
    testID?: string;
    onPress?: () => void;
  }
  export default class Svg extends Component<SvgProps> {}
}
