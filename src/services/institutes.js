import { supabase } from "../lib/supabase"

export async function getInstitutes() {
    const { data, error } = await supabase
        .from("institutes")
        .select("id, name, email_domain")
        .order("name")

    if (error) {
        console.error("Error fetching institutes:", error)
        return []
    }

    return data
}
