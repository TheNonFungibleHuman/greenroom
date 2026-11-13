import { redirect } from 'next/navigation'

/**
 * Settings used to be its own screen with its own nav, so moving between it and the
 * week changed the shape of the app. Everything it held now lives on the account page,
 * which keeps the same rail as everything else.
 */
export default function Settings() {
  redirect('/profile')
}
