import { supabase } from "./supabaseClient.js"
import './landingpage.css'

function SignUpButton({text, version}){

    async function signUpWithGoogle(){

        const {error} = await supabase.auth.signInWithOAuth({
                provider: 'google'
            });

            if (error){
                console.error(error)
            }
    }


    return(
        <button className={`signUpButton${version}`} onClick={() => signUpWithGoogle()}>{text}</button>
    )
}
export default SignUpButton;