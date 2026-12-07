import { Input as InputBase } from "./Input";
import { TextArea } from "./TextArea";

/** Input 组件，附 antd 风格静态成员 Input.TextArea */
export const Input = Object.assign(InputBase, { TextArea });

export { TextArea };
export type { InputProps, InputSize, InputStatus } from "./Input";
export type { TextAreaProps, TextAreaResize } from "./TextArea";
