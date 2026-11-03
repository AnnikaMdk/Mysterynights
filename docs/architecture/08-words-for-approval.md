# New words, for your approval

Every sentence and label added in phases 6 to 8 that a person will read.
They are working drafts. Reply with a number and your version, or "ok".

Files: `src/components/admin/builder/*`, `src/components/timeline/*`,
`src/components/desk/OtherThings.tsx`, `supabase/schema-v72.sql`,
`schema-v73.sql`, `schema-v74.sql`.

---

## Players see these

### The timeline screen

1. SEND THIS ORDER
2. SENDING
3. "{n} tries left for your team" / "1 try left for your team"
4. "That is the right order." (used when the timeline has no text of its own)
5. "{n} moments are in the wrong place." / "1 moment is in the wrong place."
6. "That is not the right order, and there are no tries left." (used when the timeline has no text of its own)
7. ‹ YOUR DESK (the link back)
8. Screen reader only: "Move "{moment}" earlier" / "Move "{moment}" later"
9. Error when a line is sent with a moment missing: "Put every moment in the line before you send it."
10. Error when the timeline is not theirs: "This has not been given to you."
11. Error when not on a case: "You are not on a case."

### Points, in the standings' reasons

12. "Put {timeline} in order in {n} tries" / "… in 1 try"
13. "Opened {lock} in {n} tries" / "… in 1 try"
14. "The analyst got you past {lock}"
15. "Found {spot} in {scene}"
16. "{player} named {person}"

---

## Only you see these (the Control Room)

### Tabs

17. BUILDER — "Slides, requests, rules, the look, the points and the ending"
18. TIMELINES — "Moments for a team to put in order"
19. The SWITCHES tab now lists: "The timeline — Moments from the case, shuffled, for a team to put in the order they happened."

### BUILDER: the section buttons

20. SLIDES · REQUESTS · RULES · LOOK · POINTS · ENDING · CHECK AND TEST

### SLIDES

21. NO. · TITLE · WHAT IT SAYS · IT SHOWS · WHICH LOCK · MINUTES AFTER THE START · IT HANDS OUT
22. When it shows: "When the room starts" · "When everyone presses READY" · "When a lock is opened" · "After a number of minutes" · "When the accusations are revealed"
23. "Opens the accusation" · "Starts the next interview round" · "Interviews in it"
24. ADD A SLIDE · SAVE · SAVING · UNDO · DELETE
25. Confirm: "Delete slide {n}, "{title}"? Rooms that have seen it keep nothing it gave them."

### REQUESTS

26. WHAT THEY ASK FOR · ASKABLE FROM ("The start") · ONLY AFTER ("Nothing else") · AN INTERVIEW WITH ("Nobody: it is a file or a search") · Granted · THE ANSWER · IT HANDS OUT
27. ADD A REQUEST · Confirm: "Delete the request "{label}"?"

### RULES

28. NAME (placeholder "What this rule is for") · WHEN · WHICH ONE · IF · FLAG NAME · THEN
29. When: "a slide is shown" · "a lock is opened" · "a request is granted" · "a timeline is put in the right order" · "a timeline runs out of tries"
30. If: "Always" · "A lock is already open" · "A slide has already been shown" · "A flag is set" · "A flag is not set"
31. Then: "Show a slide" · "Hand something out" · "Take something back" · "Set a flag" · "Open the accusation"
32. "The player's own flag, not the room's" · "For the player who did it" · "Only once per room" · "On"
33. ADD A RULE · ADD WHAT HAPPENS · REMOVE · CANCEL · EDIT
34. "This case has no rules of its own yet." · "(off)" · "(made outside the builder)"
35. Error: "That rule is not complete. Check every choice is filled in."
36. Picker blanks: "Any" · "Choose one" · "Choose a slide" · "Choose a thing" · "Choose a lock"

### LOOK

37. "This case uses the {preset} preset as it is. Change the preset on the STORYLINES tab."
38. GIVE IT A LOOK OF ITS OWN · NAME · STARTS FROM · COLOURS · FONTS, FROM GOOGLE FONTS · WORDS
39. Colours: Background · Panels · Text · Accent · Ink on paper · "use the preset's"
40. Fonts: Headings · Body text · Printed matter · placeholders "Family name", "https://fonts.googleapis.com/css2?family=..."
41. SAVE THE LOOK · USE THE PLAIN PRESET · "Saved. Rooms see it the next time a screen opens."
42. Confirm: "Go back to the plain preset? The look stays saved, but this case stops using it."
43. Error: "Something in the look is not allowed. Colours must be plain colours, and fonts must come from Google Fonts."

### POINTS

44. "A lock opened at the first try" · "A lock opened at the last try" · "Each spot found in a scene" · "Naming the right person" · "A lock the analyst got them past"
45. SAVE THE POINTS · "Saved. The standings follow at once."

### ENDING

46. THE ENDING · "They name one person, and one is right" · "They name one person, and more than one is right" · "There is no accusation"
47. WHO IS RIGHT · placeholder "What the players read once it is settled" · SAVE THE ENDING · "Saved."
48. "This case has no people yet. Add them on the FILES tab, as person files."

### CHECK AND TEST

49. CHECK THE CASE · PLAY IT IN A TEST ROOM · MUST FIX · NOTE
50. "Nothing found. The case can be played through."
51. Confirm: "Open a test room on this case and sit in it yourself? It stays out of the standings."
52. A test room is named "Test: {case title}".

### What CHECK THE CASE can say

53. "The case has no slides yet, so nothing happens when a room starts."
54. "No slide shows when the room starts, so the players begin with a blank screen."
55. "Slide {n} ({title}) waits for a lock that is not in this case."
56. "Slide {n} ({title}) waits for {lock}, but nothing ever hands that lock out."
57. "{Kind} "{title}" is never handed out by a slide, a request or a rule."
58. "Lock "{title}" has no answer."
59. "Rule "{name}" hands out something that is not in this case."
60. "Rule "{name}" shows a slide that is not in this case."
61. "Rule "{name}" waits for "{event}", which nothing in this case sends. It will never run."
62. "No slide opens the accusation, so the case never ends. Mark the slide that should, or set the accusation to none."
63. "Nobody is marked as the right answer, so every accusation will be left unjudged."

### TIMELINES tab

64. TITLE · WHAT THE TEAM IS TOLD · "Tries for the team" · "Moments allowed out of place" · "Shuffle the moments" · "Show each moment's time"
65. WHEN THEY GET IT RIGHT · WHEN THE TRIES RUN OUT · THE MOMENTS, IN THE ORDER THEY HAPPENED · "Order" · placeholder "Its time, if shown"
66. ADD A TIMELINE · ADD A MOMENT · REMOVE · DELETE · Confirm: "Delete {what}?"
