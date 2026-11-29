export interface TextFieldConfig {
    placeholder: string;
    minLength?: number;
    maxLength?: number;
    multiline: boolean;
}

export type TextFieldValue = string;