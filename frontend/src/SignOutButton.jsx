import {supabase} from "./supabaseClient.js"
import './horizontalnavbar.css'

export default function SignOutButton() {

    async function signOut() {
        const {error} = await supabase.auth.signOut();
        if (error) console.error(error);
    }

    return (
        <button className="signOutButton" onClick={signOut}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
                <path d="M10 16l-4-4 4-4" />
                <path d="M6 12h10" />
            </svg>
            <span>Sign out</span>
        </button>
    )
}