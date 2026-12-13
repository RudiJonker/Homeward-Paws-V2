I suggest this implementation order:
1. I found an animal
   Create a public “Found” report for an animal the user has found or currently has in their care.
2. Standalone sighting
   Report a roaming animal without linking it to an existing missing alert. This differs from “Found” because the reporter may no longer be with the animal.
3. Privacy and reunion safety
   Define contact visibility, safe meeting guidance, handover confirmation, and what information remains private.
4. WhatsApp communication
   Build this after the privacy rules are settled.
5. Push notifications with sound
   Your notes list this twice, so we can treat it as one feature. Notifications could cover sightings, matching reports, status changes, and reunion updates.
6. Profile menu expansion
   Add Privacy, Sponsors, and Share App.
   During Android beta testing, Share App should send https://www.digitack.co.za/paws/beta.html. Replace it with the public Google Play listing URL when the app launches there.
7. AdMob banners
   Add these after the principal screens and layouts are stable.
8. Google Play requirements for February 2027
   Perform a compliance review closer to release, while accounting for relevant requirements during development.
The best next step is I found an animal. I’d distinguish the two upcoming report types like this:
- Found: “I have this animal or know it is currently safe.”
- Sighted: “I saw this animal, but it is not in my care.”
9. Terms of Use and Privacy Policy — implemented and tested on Android.
   Sign-up links to both published pages. Create account is enabled after the user agrees to the Terms of Use and acknowledges the Privacy Policy.
10. Sign up and log in with Google — next.
    Use Supabase Auth and carry the same Terms of Use and Privacy Policy acknowledgement into first-time Google sign-up. New members complete their profile before reaching Home.
11. Automatic report expiry — scheduled daily at 03:00 South Africa time.
    Cleanup covers reunited reports after 60 days and active standalone Found or Sighted reports with no responses after 60 days. Saved profiles under My Pets are kept.
    Follow up on 1 December 2026. In Supabase → Cron → Jobs, confirm the first run of homeward-paws-report-expiry shows Succeeded.
12. Air Kaya follow-up after finalising Homeward Paws
    Return to the Air Kaya chat to review the open Google Play Location permissions declaration. Play Console shows a compliance deadline of 28 January 2027.

13. Provide complete app flow for Gpt to build new user manual to include in the app.
