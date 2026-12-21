
export interface Constant {
    uuid: string;
    name: string;
    normalized_name: string;
    field_type: string;
    group_uuid?: string | null;
    props?: Record<string, unknown> | null;
    is_required?: boolean;
    is_unique?: boolean;
    value?: unknown;
}
