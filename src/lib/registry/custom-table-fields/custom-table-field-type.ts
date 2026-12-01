
import type { Component } from 'svelte';

export interface CustomFieldType<TConfig = unknown, TValue = unknown> {
    type: string;
    label: string;
    description?: string;

    defaultConfig: () => TConfig;

    ConfigComponent: Component<{
        config: TConfig;
        onChange: (config: TConfig) => void;
    }>|null;

    InputComponent: Component<{
        value: TValue;
        config: TConfig;
        onChange: (value: TValue) => void;
    }>|null;

    DisplayComponent: Component<{
        value: TValue;
        config: TConfig;
    }>|null;
}

