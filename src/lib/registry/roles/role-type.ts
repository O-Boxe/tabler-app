
export interface Role {
    uuid: string;
    name: string;
    normalized_name: string;
    slug: string;
    
    table_uuid: string;
    table_roles: TableRole[];

    created_at: string;
    updated_at: string;
}

export interface TableRole {

    // Permissions sur les records
    record_permissions: {
        read: boolean;
        create: boolean;
        update: boolean;
        delete: boolean;
    };

    // Restrictions sur les records
    record_filters: null|unknown;

    // Permissions sur la structure de la table
    table_permissions: {
        edit_general_settings: boolean;
        edit_relation_settings: boolean;
        clear_records: boolean;
        clear_column: boolean;
        delete_table: boolean;
    };
}

