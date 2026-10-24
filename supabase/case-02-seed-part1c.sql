-- Part 1c of the seed. Run in order: 1a, 1b, 1c, then part 2.
begin;

insert into public.folders
  (id, storyline_id, title, subject, kind, cover_label, is_suspect,
   interview_group, interview_intro, interview_figure_url,
   interview_room_url, interview_summary, interview_decline,
   sort_order)
values ($t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Ruiz, Hector$t$, $t$Sergeant · Armory$t$,
        $t$person$t$, $t$STAFF · ARM$t$,
        false,
        $t$staff$t$, $t$He keeps his cap in his hands the whole time.$t$,
        null, null,
        $t$You spoke to Ruiz. Cap in his hands the whole time, and plainly uneasy about
saying any of it out loud.

Rifles went out for the raid on the Director's signature, the restricted one
among them.

The book says all of it came back. He did not see it come back. He was sent
home early and the Director signed the returns himself, which had never
happened before.

The case is sitting in the rack. Nobody has told him to open it.$t$,
        $t$"I couldn’t say, sir."$t$, 11)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, title = excluded.title,
  subject = excluded.subject, kind = excluded.kind,
  cover_label = excluded.cover_label, is_suspect = excluded.is_suspect,
  interview_group = excluded.interview_group,
  interview_intro = excluded.interview_intro,
  interview_figure_url = excluded.interview_figure_url,
  interview_room_url = excluded.interview_room_url,
  interview_summary = excluded.interview_summary,
  interview_decline = excluded.interview_decline,
  sort_order = excluded.sort_order;
insert into public.folder_pages (id, folder_id, page_order, heading, content)
values ($t$0c2a0003-0000-4000-8000-000000001101$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 1,
        $t$Staff record$t$,
        $t$RUIZ, Hector. Sergeant, quartermaster of the strike-team armory.

Four years in the job. Signs every weapon out, counts every weapon back in.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
insert into public.folder_pages (id, folder_id, page_order, heading, content)
values ($t$0c2a0003-0000-4000-8000-000000001102$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 2,
        $t$Staff summary$t$,
        $t$RUIZ, Hector · Sergeant, quartermaster of the strike-team armory.

With the Agency since 2022. Eleven years' military service before that.

Clearance: Section. Status: active.

He signs every weapon out and counts every weapon back in. The book is his,
and his name is on every page of it except Thursday night.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
insert into public.folder_pages (id, folder_id, page_order, heading, content)
values ($t$0c2a0003-0000-4000-8000-000000001103$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 3,
        $t$Medical, latest$t$,
        $t$Last examination: August 30, 2026. Agency medical wing.

Fitness: cleared. No restrictions.

Nothing further on file.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
delete from public.folder_pages
 where folder_id = $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid and page_order > 3;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001101$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 1,
        $t$What went out on Thursday's raid?$t$,
        $t$"Six service rifles and one Tier III long gun. Serial T3-0417. All of it on the Director's signature."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001101$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001102$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 2,
        $t$Did it all come back?$t$,
        $t$"The book says it did. I didn't see it. Director Reed sent me home at ten and signed the returns himself. First time he's done that in the four years I've been here."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001102$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001103$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 3,
        $t$Is the Tier III in the armory right now?$t$,
        $t$"There's a case with that number on it sitting in the rack. I sign for the case. Nobody's asked me about what's in it."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001103$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001104$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 4,
        $t$Where were you today?$t$,
        $t$"The armory. Weekly count, and then they sent me up here."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001104$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001105$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 5,
        $t$Who do you think did it?$t$,
        $t$"Not for me to say, sir."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001105$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001106$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 6,
        $t$How long have you worked here?$t$,
        $t$"Four years here. Eleven in the army before that."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001106$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001107$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 7,
        $t$What was the President like?$t$,
        $t$"Never met him. I would not expect to."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001107$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001108$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 8,
        $t$Why should we believe you?$t$,
        $t$"Everything I sign, I counted. That is the whole of my job."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001108$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001109$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 9,
        $t$Can you prove it?$t$,
        $t$"The book is in the rack room. I have never been afraid of the book."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001109$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001110$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 10,
        $t$What happens now?$t$,
        $t$"Somebody tells me, eventually."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001110$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001111$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 11,
        $t$Are you lying to us?$t$,
        $t$"No, sir."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001111$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001112$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 12,
        $t$Do you trust Director Reed?$t$,
        $t$"He has been good to me for four years. I still want to know why he sent me home."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001112$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001113$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 13,
        $t$Hello$t$,
        $t$"Afternoon, sir. Ma’am."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001113$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001114$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 14,
        $t$Hi$t$,
        $t$"Sir."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001114$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001115$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 15,
        $t$How are you?$t$,
        $t$"Fine, sir. A bit out of place in an office."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001115$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001116$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 16,
        $t$Who are you?$t$,
        $t$"Hector Ruiz, sergeant. Quartermaster of the strike-team armory."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001116$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001117$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 17,
        $t$What is your name?$t$,
        $t$"Ruiz, sir."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001117$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001118$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 18,
        $t$Do you know why you are here?$t$,
        $t$"Something about the rack, I would think."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001118$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001119$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 19,
        $t$Would you like some water?$t$,
        $t$"No, sir. Thank you."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001119$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001120$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 20,
        $t$Thank you for coming in.$t$,
        $t$"Not at all, sir."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001120$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001121$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 21,
        $t$Where were you on Wednesday night?$t$,
        $t$"In the armory until six, sir. Then home."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001121$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001122$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid, 22,
        $t$Did you do it?$t$,
        $t$"No, sir."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001122$t$::uuid and sort_order > 0;
delete from public.interview_questions
 where folder_id = $t$0c2a0002-0000-4000-8000-000000000011$t$::uuid and sort_order > 22;

-- Disk activity, C-06  (files/30-c06-log.md, 1 pages)
insert into public.folders
  (id, storyline_id, title, subject, kind, cover_label, is_suspect,
   interview_group, interview_intro, interview_figure_url,
   interview_room_url, interview_summary, interview_decline,
   sort_order)
values ($t$0c2a0002-0000-4000-8000-000000000012$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Disk activity, C-06$t$, $t$Workstation C-06, Wed 9 Dec 2026, 20:02 – 23:08$t$,
        $t$topic$t$, $t$IT RECOVERY · DISK$t$,
        false,
        null, null,
        null, null,
        null,
        null, 12)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, title = excluded.title,
  subject = excluded.subject, kind = excluded.kind,
  cover_label = excluded.cover_label, is_suspect = excluded.is_suspect,
  interview_group = excluded.interview_group,
  interview_intro = excluded.interview_intro,
  interview_figure_url = excluded.interview_figure_url,
  interview_room_url = excluded.interview_room_url,
  interview_summary = excluded.interview_summary,
  interview_decline = excluded.interview_decline,
  sort_order = excluded.sort_order;
insert into public.folder_pages (id, folder_id, page_order, heading, content)
values ($t$0c2a0003-0000-4000-8000-000000001201$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000012$t$::uuid, 1,
        $t$Disk activity$t$,
        $t$WORKSTATION C-06 · REBUILT FROM THE DISK BY R. MENON, FRI 11 DEC
NOT THE WINDOW JOURNAL. What was read, written and opened, in order.
SESSION OPENED 20:02 · BADGE 4471 · COLE, E.

20:02  session start
20:04  MAIL — inbox
20:09  TASKING — open items (3)
20:11  TASKING — item 7714, eastern assessment
20:26  MAIL — compose, discarded
20:31  TRAFFIC VIEWER — DIR-level, last 30 days
20:44  TRAFFIC VIEWER — filter: PRES
20:58  TRAFFIC VIEWER — filter: PRES, relay 198.51.100.14
21:09  NOTES — untitled
21:17  NOTES — saved, "ask him myself"
21:22  MAIL — inbox
21:24  idle
21:31  idle
21:38  idle

21:46  TRAFFIC VIEWER — filter: PRES, 8–10 DEC
21:48  RESOLVER — query 203.0.113.47
21:49  RESOLVER — result written to session
21:52  TRAFFIC VIEWER — export, 1 file
21:55  ASSESSOR · KERN COUNTY — parcel 118-402-11 · OKAFOR, D. · 9 CANDELA WAY, TEHACHAPI
21:58  ASSESSOR · SAN BERNARDINO COUNTY — parcel 220-884-03 · LINDQVIST, P. · 44 ARROWHEAD LANE, BIG BEAR CITY
22:03  ASSESSOR · VENTURA COUNTY — parcel 066-150-27 · ABARA, J. · 7 SALT CREEK ROAD, OJAI
22:07  ASSESSOR · INYO COUNTY — parcel 041-213-06 · HALE, M. · 2 BLACKPINE ROAD, LONE PINE
22:09  ASSESSOR · INYO COUNTY — parcel 041-213-06, print preview
22:12  REMOVABLE VOLUME — mounted
22:14  REMOVABLE VOLUME — write, 4 files
22:16  REMOVABLE VOLUME — ejected
22:17  TRAFFIC VIEWER — closed
22:18  idle
22:31  idle
22:44  idle
23:02  idle
23:08  session ended at the console, no sign-out

NOTE (R. MENON): The badge on this session is Director Cole's and it is the
only badge on it. A session does not change hands when the chair does.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
delete from public.folder_pages
 where folder_id = $t$0c2a0002-0000-4000-8000-000000000012$t$::uuid and page_order > 1;
delete from public.interview_questions
 where folder_id = $t$0c2a0002-0000-4000-8000-000000000012$t$::uuid and sort_order > 0;

-- Tier III inventory  (files/40-armory.md, 1 pages)
insert into public.folders
  (id, storyline_id, title, subject, kind, cover_label, is_suspect,
   interview_group, interview_intro, interview_figure_url,
   interview_room_url, interview_summary, interview_decline,
   sort_order)
values ($t$0c2a0002-0000-4000-8000-000000000013$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Tier III inventory$t$, $t$Strike-team armory, restricted rack, as of Friday 11 December$t$,
        $t$topic$t$, $t$ARMORY · RESTRICTED$t$,
        false,
        null, null,
        null, null,
        null,
        null, 13)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, title = excluded.title,
  subject = excluded.subject, kind = excluded.kind,
  cover_label = excluded.cover_label, is_suspect = excluded.is_suspect,
  interview_group = excluded.interview_group,
  interview_intro = excluded.interview_intro,
  interview_figure_url = excluded.interview_figure_url,
  interview_room_url = excluded.interview_room_url,
  interview_summary = excluded.interview_summary,
  interview_decline = excluded.interview_decline,
  sort_order = excluded.sort_order;
insert into public.folder_pages (id, folder_id, page_order, heading, content)
values ($t$0c2a0003-0000-4000-8000-000000001301$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000013$t$::uuid, 1,
        $t$Restricted rack, serial check$t$,
        $t$STRIKE-TEAM ARMORY · RESTRICTED RACK · TIER III
PHYSICAL CHECK, FRI 11 DEC, 14:20 · H. RUIZ, SGT

T3-0415  ·  in rack  ·  last out 14 Oct, returned same day
T3-0416  ·  in rack  ·  last out 2 Nov, returned same day
T3-0417  ·  in rack  ·  out 10 Dec 18:40, returned 10 Dec 23:58
T3-0418  ·  in rack  ·  last out 21 Sep, returned same day
T3-0419  ·  OUT      ·  since 1 Dec. Liaison tasking. See book.
T3-0420  ·  in rack  ·  last out 7 Aug, returned same day

FIVE OF SIX PRESENT.

Note (H. RUIZ): The case for T3-0419 is in the rack with the number on it.
The case is empty. I have been signing the weekly count against the case, not
against the weapon. That is the normal way when a weapon is out on a standing
order. I am writing down here that nobody has asked me about it since
1 December.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
delete from public.folder_pages
 where folder_id = $t$0c2a0002-0000-4000-8000-000000000013$t$::uuid and page_order > 1;
delete from public.interview_questions
 where folder_id = $t$0c2a0002-0000-4000-8000-000000000013$t$::uuid and sort_order > 0;

-- The armory book  (files/41-armory-book.md, 2 pages)
insert into public.folders
  (id, storyline_id, title, subject, kind, cover_label, is_suspect,
   interview_group, interview_intro, interview_figure_url,
   interview_room_url, interview_summary, interview_decline,
   sort_order)
values ($t$0c2a0002-0000-4000-8000-000000000014$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$The armory book$t$, $t$Sign-out ledger, restricted rack, 1–11 December$t$,
        $t$topic$t$, $t$ARMORY · BOOK$t$,
        false,
        null, null,
        null, null,
        null,
        null, 14)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, title = excluded.title,
  subject = excluded.subject, kind = excluded.kind,
  cover_label = excluded.cover_label, is_suspect = excluded.is_suspect,
  interview_group = excluded.interview_group,
  interview_intro = excluded.interview_intro,
  interview_figure_url = excluded.interview_figure_url,
  interview_room_url = excluded.interview_room_url,
  interview_summary = excluded.interview_summary,
  interview_decline = excluded.interview_decline,
  sort_order = excluded.sort_order;
insert into public.folder_pages (id, folder_id, page_order, heading, content)
values ($t$0c2a0003-0000-4000-8000-000000001401$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000014$t$::uuid, 1,
        $t$Sign-out ledger, restricted rack$t$,
        $t$STRIKE-TEAM ARMORY · RESTRICTED RACK · SIGN-OUT BOOK
1 DEC – 11 DEC 2026

01 DEC · 17:10 · T3-0419 · OUT
  TASKING INT-1201-07 · liaison, standing
  RAISED BY International Affairs, liaison desk
  AUTHORITY Director D. Carter, standing authority on file
  COLLECTED BY courier, Agency plates, signature illegible
  RETURN DUE on completion of tasking. No date given.

02 DEC · 06:15 · ENTRY AMENDED
  Tasking number corrected to INT-1202-01. Raised 2 Dec, not 1 Dec.
  Amended by liaison desk. Same standing authority.

10 DEC · 18:40 · T3-0417 · OUT
  TASKING TAC-1210-03 · Van Nuys
  COMMANDING Director M. Reed
  WITH 6 service rifles

10 DEC · 23:58 · T3-0417 · IN
  All items returned. Signed: M. Reed.
  (Quartermaster off duty from 22:00.)

11 DEC · 14:20 · PHYSICAL CHECK
  Five of six present. T3-0419 outstanding, 10 days.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
insert into public.folder_pages (id, folder_id, page_order, heading, content)
values ($t$0c2a0003-0000-4000-8000-000000001402$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000014$t$::uuid, 2,
        $t$Standing authority, note$t$,
        $t$A standing authority is a signature kept on file. It lets a desk move
equipment without waking a Director at four in the morning. International
Affairs has had one since 2019.

It is used perhaps twice a year.

Anyone on the liaison desk can use it. The Director never sees the request,
and nobody tells him one was made.

Where the Director was between 1 and 8 December is in his personnel file.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
delete from public.folder_pages
 where folder_id = $t$0c2a0002-0000-4000-8000-000000000014$t$::uuid and page_order > 2;
delete from public.interview_questions
 where folder_id = $t$0c2a0002-0000-4000-8000-000000000014$t$::uuid and sort_order > 0;

-- Interview groups: how many of each a team may choose.
delete from public.storyline_interview_groups where storyline_id = $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid;
insert into public.storyline_interview_groups (storyline_id, group_name, picks)
values ($t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, $t$heads$t$, 2);
insert into public.storyline_interview_groups (storyline_id, group_name, picks)
values ($t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, $t$staff$t$, 3);

-- 3. Locks ------------------------------------------------------------
-- Solutions never reach a player; try_lock() checks them on the server.
-- Lock 1: The trace  (answer: 203.0.113.47)
insert into public.locks
  (id, storyline_id, title, prompt, kind, code_length, solution,
   case_sensitive, success_text, failure_text, hint_text,
   max_attempts, sort_order)
values ($t$0c2a0006-0000-4000-8000-000000000001$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$The trace$t$,
        $t$Find the IP address.$t$,
        'text', 12,
        $t$203.0.113.47$t$, false,
        $t$11 Halloran Ridge Road. The Hollywood Hills, off Mulholland.$t$,
        $t$Nothing moves.$t$, null,
        999, 1)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, title = excluded.title,
  prompt = excluded.prompt, kind = excluded.kind,
  code_length = excluded.code_length, solution = excluded.solution,
  case_sensitive = excluded.case_sensitive,
  success_text = excluded.success_text,
  failure_text = excluded.failure_text, hint_text = excluded.hint_text,
  max_attempts = excluded.max_attempts, sort_order = excluded.sort_order;

-- Lock 2: The door  (answer: 190372)
insert into public.locks
  (id, storyline_id, title, prompt, kind, code_length, solution,
   case_sensitive, success_text, failure_text, hint_text,
   max_attempts, sort_order)
values ($t$0c2a0006-0000-4000-8000-000000000002$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$The door$t$,
        $t$Six digits on the keypad beside the door.$t$,
        'text', 6,
        $t$190372$t$, false,
        $t$The door opens.$t$,
        $t$Nothing moves.$t$, null,
        10, 2)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, title = excluded.title,
  prompt = excluded.prompt, kind = excluded.kind,
  code_length = excluded.code_length, solution = excluded.solution,
  case_sensitive = excluded.case_sensitive,
  success_text = excluded.success_text,
  failure_text = excluded.failure_text, hint_text = excluded.hint_text,
  max_attempts = excluded.max_attempts, sort_order = excluded.sort_order;

-- Lock 3: Console C-06  (answer: w11)
insert into public.locks
  (id, storyline_id, title, prompt, kind, code_length, solution,
   case_sensitive, success_text, failure_text, hint_text,
   max_attempts, sort_order)
values ($t$0c2a0006-0000-4000-8000-000000000003$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Console C-06$t$,
        $t$Console C-06 · E. Cole · window journal · Wed 09 Dec 2026 · recovered

Each OPEN gives the new window a handle. CLOSE shuts the window on top.

21:02  OPEN   w01  mail
21:04  OPEN   w02  trace_7
21:06  OPEN   w03  notes
21:08  CLOSE
21:09  OPEN   w04  chat
21:11  OPEN   w05  feeds
21:13  CLOSE
21:14  CLOSE
21:15  CLOSE
21:17  OPEN   w06  docs
21:19  OPEN   w07  trace_7
21:22  OPEN   w08  chat
21:24  CLOSE
21:26  CLOSE
21:27  OPEN   w09  term
21:29  OPEN   w10  notes
21:31  CLOSE
21:33  CLOSE
21:38  OPEN   w11  trace_7
21:41  OPEN   w12  chat
21:43  OPEN   w13  notes
21:44  CLOSE
21:45  CLOSE
21:47  SCREEN LOCKED

Which window was on the screen when it locked?$t$,
        'text', 3,
        $t$w11$t$, false,
        $t$w11 · trace_7 · restored

  route resolved
  origin  203.0.113.47

w06 · docs · restored   [beneath w11]

  notes.txt · last edited 21:18

  Wednesday.

  Still chewing on this. It isn't Vicky, it isn't Reed, it
  isn't Carter, and it was never going to be me.

  He's been bringing someone up for years and kept him off
  every list. Home Security, of all places. Adrian Blake,
  HS-40117. Every posting he's ever had, signed off by H.
  himself. On paper the man reports to nobody.

  I've been telling myself for a year I should say something.
  I'm not going to. Let it go.$t$,
        $t$Nothing moves.$t$, null,
        5, 3)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, title = excluded.title,
  prompt = excluded.prompt, kind = excluded.kind,
  code_length = excluded.code_length, solution = excluded.solution,
  case_sensitive = excluded.case_sensitive,
  success_text = excluded.success_text,
  failure_text = excluded.failure_text, hint_text = excluded.hint_text,
  max_attempts = excluded.max_attempts, sort_order = excluded.sort_order;

-- Lock 4: Medical — Carter  (answer: Veskara)
insert into public.locks
  (id, storyline_id, title, prompt, kind, code_length, solution,
   case_sensitive, success_text, failure_text, hint_text,
   max_attempts, sort_order)
values ($t$0c2a0006-0000-4000-8000-000000000004$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Medical — Carter$t$,
        $t$CARTER, Daniel · Director of International Affairs

Verification required.

Destination of most recent foreign travel:$t$,
        'text', 7,
        $t$Veskara$t$, false,
        $t$Travel shots for Veskara, given Monday, November 23.

Cleared to travel December 1-8.$t$,
        $t$Nothing moves.$t$, null,
        5, 4)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, title = excluded.title,
  prompt = excluded.prompt, kind = excluded.kind,
  code_length = excluded.code_length, solution = excluded.solution,
  case_sensitive = excluded.case_sensitive,
  success_text = excluded.success_text,
  failure_text = excluded.failure_text, hint_text = excluded.hint_text,
  max_attempts = excluded.max_attempts, sort_order = excluded.sort_order;

-- Lock 5: Medical — Reed  (answer: 12/10/2026)
insert into public.locks
  (id, storyline_id, title, prompt, kind, code_length, solution,
   case_sensitive, success_text, failure_text, hint_text,
   max_attempts, sort_order)
values ($t$0c2a0006-0000-4000-8000-000000000005$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Medical — Reed$t$,
        $t$REED, Marcus · Director of Tactical Operations

Verification required.

Date of most recent deployment (MM/DD/YYYY):$t$,
        'text', 10,
        $t$12/10/2026$t$, false,
        $t$Long-range marksman certification: current, renewed in October.

Cleared for deployment.$t$,
        $t$Nothing moves.$t$, null,
        5, 5)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, title = excluded.title,
  prompt = excluded.prompt, kind = excluded.kind,
  code_length = excluded.code_length, solution = excluded.solution,
  case_sensitive = excluded.case_sensitive,
  success_text = excluded.success_text,
  failure_text = excluded.failure_text, hint_text = excluded.hint_text,
  max_attempts = excluded.max_attempts, sort_order = excluded.sort_order;

-- Lock 6: Medical — Cole  (answer: C-06)
insert into public.locks
  (id, storyline_id, title, prompt, kind, code_length, solution,
   case_sensitive, success_text, failure_text, hint_text,
   max_attempts, sort_order)
values ($t$0c2a0006-0000-4000-8000-000000000006$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Medical — Cole$t$,
        $t$COLE, Ethan · Director of Cyber Operations

Verification required.

Assigned workstation:$t$,
        'text', 4,
        $t$C-06$t$, false,
        $t$Found unresponsive at his desk Wednesday, December 9, 11:10 PM. Best estimate is he went under around 9:30.

Tox screen, sample taken Thursday morning: positive for a sedative. Not prescribed to him, no history of use.

Suspended pending review, Thursday, December 10.$t$,
        $t$Nothing moves.$t$, null,
        5, 6)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, title = excluded.title,
  prompt = excluded.prompt, kind = excluded.kind,
  code_length = excluded.code_length, solution = excluded.solution,
  case_sensitive = excluded.case_sensitive,
  success_text = excluded.success_text,
  failure_text = excluded.failure_text, hint_text = excluded.hint_text,
  max_attempts = excluded.max_attempts, sort_order = excluded.sort_order;

-- Lock 7: Medical — Morgan  (answer: 19:38)
insert into public.locks
  (id, storyline_id, title, prompt, kind, code_length, solution,
   case_sensitive, success_text, failure_text, hint_text,
   max_attempts, sort_order)
values ($t$0c2a0006-0000-4000-8000-000000000007$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Medical — Morgan$t$,
        $t$MORGAN, Victoria · Head of Operations

Verification required.

Time of last call with the President (HH:MM):$t$,
        'text', 5,
        $t$19:38$t$, false,
        $t$Emergency contact: A. Blake.

Annual physical up to date. Nothing on file.$t$,
        $t$Nothing moves.$t$, null,
        5, 7)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, title = excluded.title,
  prompt = excluded.prompt, kind = excluded.kind,
  code_length = excluded.code_length, solution = excluded.solution,
  case_sensitive = excluded.case_sensitive,
  success_text = excluded.success_text,
  failure_text = excluded.failure_text, hint_text = excluded.hint_text,
  max_attempts = excluded.max_attempts, sort_order = excluded.sort_order;

-- Lock 8: Medical — Blake  (answer: HS-40117)
insert into public.locks
  (id, storyline_id, title, prompt, kind, code_length, solution,
   case_sensitive, success_text, failure_text, hint_text,
   max_attempts, sort_order)
values ($t$0c2a0006-0000-4000-8000-000000000008$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Medical — Blake$t$,
        $t$BLAKE, Adrian · Head of Home Security

Verification required.

Service number:$t$,
        'text', 8,
        $t$HS-40117$t$, false,
        $t$File opened in 2003. He was 19. No next of kin listed.

Seen by Samuel Price, MD — private practice, not one of ours.

Every annual since 2003 signed by the same hand.$t$,
        $t$Nothing moves.$t$, null,
        5, 8)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, title = excluded.title,
  prompt = excluded.prompt, kind = excluded.kind,
  code_length = excluded.code_length, solution = excluded.solution,
  case_sensitive = excluded.case_sensitive,
  success_text = excluded.success_text,
  failure_text = excluded.failure_text, hint_text = excluded.hint_text,
  max_attempts = excluded.max_attempts, sort_order = excluded.sort_order;

-- Lock 9: The cuttings  (answer: 162)
insert into public.locks
  (id, storyline_id, title, prompt, kind, code_length, solution,
   case_sensitive, success_text, failure_text, hint_text,
   max_attempts, sort_order)
values ($t$0c2a0006-0000-4000-8000-000000000009$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$The cuttings$t$,
        $t$The six cuttings are on your desk, under THE CUTTINGS.

Three digits. They belong to one of the papers.$t$,
        'text', 3,
        $t$162$t$, false,
        $t$It is not an address.$t$,
        $t$Nothing moves.$t$, null,
        3, 9)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, title = excluded.title,
  prompt = excluded.prompt, kind = excluded.kind,
  code_length = excluded.code_length, solution = excluded.solution,
  case_sensitive = excluded.case_sensitive,
  success_text = excluded.success_text,
  failure_text = excluded.failure_text, hint_text = excluded.hint_text,
  max_attempts = excluded.max_attempts, sort_order = excluded.sort_order;

-- Lock 10: The cabin  (answer: Lone Pine)
insert into public.locks
  (id, storyline_id, title, prompt, kind, code_length, solution,
   case_sensitive, success_text, failure_text, hint_text,
   max_attempts, sort_order)
values ($t$0c2a0006-0000-4000-8000-000000000010$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$The cabin$t$,
        $t$Somebody went looking for him on a machine that was not theirs.

Where?$t$,
        'text', 9,
        $t$Lone Pine$t$, false,
        $t$2 Blackpine Road, Lone Pine. Two hundred miles north, in a name that is not his.$t$,
        $t$Nothing moves.$t$, null,
        5, 10)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, title = excluded.title,
  prompt = excluded.prompt, kind = excluded.kind,
  code_length = excluded.code_length, solution = excluded.solution,
  case_sensitive = excluded.case_sensitive,
  success_text = excluded.success_text,
  failure_text = excluded.failure_text, hint_text = excluded.hint_text,
  max_attempts = excluded.max_attempts, sort_order = excluded.sort_order;

-- 4. Hale's phone and laptop -------------------------------------------
insert into public.devices
  (id, storyline_id, kind, label, owner_name, lock_hint, password,
   case_sensitive, max_attempts, sort_order, late_hint)
values
  ($t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 'phone', $t$Hale — phone$t$,
   $t$Richard Hale$t$, $t$Four digits.$t$, $t$0361$t$,
   false, 5, 20, null),
  ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, 'laptop', $t$Hale — laptop$t$,
   $t$Richard Hale$t$, $t$Six digits. He wrote his down.$t$,
   $t$131184$t$, false, 5, 21, $t$It is in the phone twice. He wrote it down once, and he typed it out once.$t$)
on conflict (id) do update set
  storyline_id = excluded.storyline_id, kind = excluded.kind,
  label = excluded.label, owner_name = excluded.owner_name,
  lock_hint = excluded.lock_hint, password = excluded.password,
  case_sensitive = excluded.case_sensitive,
  max_attempts = excluded.max_attempts, sort_order = excluded.sort_order,
  late_hint = excluded.late_hint;

delete from public.device_threads where device_id = $t$0c2a0008-0000-4000-8000-000000000001$t$::uuid;
delete from public.device_calls   where device_id = $t$0c2a0008-0000-4000-8000-000000000001$t$::uuid;
delete from public.device_notes   where device_id = $t$0c2a0008-0000-4000-8000-000000000001$t$::uuid;
delete from public.device_emails  where device_id = $t$0c2a0008-0000-4000-8000-000000000002$t$::uuid;
delete from public.device_files   where device_id = $t$0c2a0008-0000-4000-8000-000000000002$t$::uuid;
insert into public.device_threads (id, device_id, contact_name, contact_meta, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000001$t$::uuid, $t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$Adrian Blake$t$, $t$+1 703 555 0119$t$, 1);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000001$t$::uuid, false, $t$Happy birthday, Adrian.$t$, $t$00:02$t$, 1);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000001$t$::uuid, true, $t$you remembered$t$, $t$00:04$t$, 2);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000001$t$::uuid, false, $t$13.11.84. I've never forgotten it.$t$, $t$00:05$t$, 3);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000001$t$::uuid, true, $t$go to bed sir$t$, $t$00:06$t$, 4);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000001$t$::uuid, false, $t$Soon. Just need to get something down in writing first.$t$, $t$00:11$t$, 5);
insert into public.device_threads (id, device_id, contact_name, contact_meta, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000002$t$::uuid, $t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$Victoria Morgan$t$, $t$Head of Operations$t$, 2);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000002$t$::uuid, true, $t$carter's back$t$, $t$Tue 19:40$t$, 1);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000002$t$::uuid, true, $t$dulles, own passport$t$, $t$Tue 19:41$t$, 2);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000002$t$::uuid, false, $t$His own passport? Coming from over there?$t$, $t$Tue 19:52$t$, 3);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000002$t$::uuid, true, $t$yeah$t$, $t$Tue 19:53$t$, 4);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000002$t$::uuid, false, $t$Keep this between us.$t$, $t$Tue 20:04$t$, 5);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000002$t$::uuid, true, $t$ok$t$, $t$Tue 20:04$t$, 6);
insert into public.device_threads (id, device_id, contact_name, contact_meta, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000003$t$::uuid, $t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$Marcus Reed$t$, $t$Director of Tactical Operations$t$, 3);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000003$t$::uuid, true, $t$audit's done, everything's signed back in$t$, $t$Mon 08:15$t$, 1);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000003$t$::uuid, false, $t$Everything?$t$, $t$Mon 09:31$t$, 2);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000003$t$::uuid, true, $t$everything we went out with, yeah$t$, $t$Mon 09:33$t$, 3);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000003$t$::uuid, true, $t$want me to send over the sheet?$t$, $t$Mon 09:33$t$, 4);
insert into public.device_threads (id, device_id, contact_name, contact_meta, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000004$t$::uuid, $t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$Daniel Carter$t$, $t$Director of International Affairs$t$, 4);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000004$t$::uuid, true, $t$just landed. nothing that can't wait until thurs$t$, $t$Tue 17:22$t$, 1);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000004$t$::uuid, false, $t$Where exactly did you fly in from, Daniel?$t$, $t$Tue 21:10$t$, 2);
insert into public.device_threads (id, device_id, contact_name, contact_meta, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000005$t$::uuid, $t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$Ethan Cole$t$, $t$Director of Cyber Operations$t$, 5);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000005$t$::uuid, true, $t$we need to talk. not over the phone$t$, $t$Thu 14:20$t$, 1);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000005$t$::uuid, false, $t$Thursday.$t$, $t$Thu 14:46$t$, 2);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000005$t$::uuid, true, $t$it can't wait$t$, $t$Thu 14:47$t$, 3);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000005$t$::uuid, false, $t$Thursday, Ethan.$t$, $t$Thu 18:02$t$, 4);
insert into public.device_threads (id, device_id, contact_name, contact_meta, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000006$t$::uuid, $t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$Ethan — personal$t$, $t$+1 571 555 0142$t$, 6);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000006$t$::uuid, true, $t$think someone's been screwing with my machine$t$, $t$01:44$t$, 1);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000006$t$::uuid, true, $t$call me as soon as you see this$t$, $t$01:45$t$, 2);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000006$t$::uuid, true, $t$please$t$, $t$01:51$t$, 3);
insert into public.device_threads (id, device_id, contact_name, contact_meta, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000007$t$::uuid, $t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$Cascade Gate & Fence$t$, $t$+1 818 555 0186$t$, 7);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000007$t$::uuid, true, $t$Morning! Just confirming Thursday between 8-10am to fix the gate motor?$t$, $t$Mon 11:02$t$, 1);
insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)
values ($t$0c2a0009-0000-4000-8000-000000000007$t$::uuid, false, $t$Thursday works fine.$t$, $t$Mon 11:30$t$, 2);
insert into public.device_notes
  (device_id, title, body, edited_label, sort_order, password, lock_hint)
values ($t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$the letter$t$, $t$the letter

in the safe at the office, not here. do not leave it to a lawyer

tell Adrian first. he should hear it from me and not from a list
with his name suddenly on it

twenty-three years of keeping him off every page, and the keeping
is the part he will not forgive me for

Samuel says put it in writing while there is still somebody to
argue with about it

if the four hear it before he does they will each make it about
themselves

D. asked about the list again on Tuesday. told him there isn't one.
he didn't believe me$t$, null, 1,
        $t$HS-40117$t$, $t$Two letters and five digits. Somebody's service number.$t$);
insert into public.device_notes
  (device_id, title, body, edited_label, sort_order, password, lock_hint)
values ($t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$never the day itself$t$, $t$never the day itself

gate      190372
store 4   230917
safe      260558
AB        131184
bike      0184
car       7742$t$, $t$14 Nov$t$, 2,
        null, null);
insert into public.device_notes
  (device_id, title, body, edited_label, sort_order, password, lock_hint)
values ($t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$Thursday$t$, $t$Thursday

gate motor, 8-10
call Jean back
flowers — Friday, before 11
cancel the car$t$, $t$Thu$t$, 3,
        null, null);
insert into public.device_notes
  (device_id, title, body, edited_label, sort_order, password, lock_hint)
values ($t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$lake house$t$, $t$lake house

gutters
boat out before the frost
someone about the road$t$, $t$Nov$t$, 4,
        null, null);
insert into public.device_notes
  (device_id, title, body, edited_label, sort_order, password, lock_hint)
values ($t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$milk, coffee, batteries (AA)$t$, $t$milk, coffee, batteries (AA)
bin bags
the good bread if they have it$t$, $t$Sun$t$, 5,
        null, null);
insert into public.device_calls
  (device_id, contact_name, contact_meta, direction, duration_label, called_label, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$Adrian Blake$t$, $t$+1 703 555 0119$t$, $t$out$t$, $t$11 min 2 sec$t$, $t$00:14$t$, 1);
insert into public.device_calls
  (device_id, contact_name, contact_meta, direction, duration_label, called_label, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$Ethan — personal$t$, $t$+1 571 555 0142$t$, $t$missed$t$, null, $t$01:46$t$, 2);
insert into public.device_calls
  (device_id, contact_name, contact_meta, direction, duration_label, called_label, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$Ethan — personal$t$, $t$+1 571 555 0142$t$, $t$missed$t$, null, $t$01:51$t$, 3);
insert into public.device_calls
  (device_id, contact_name, contact_meta, direction, duration_label, called_label, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$Victoria Morgan$t$, $t$Head of Operations$t$, $t$in$t$, $t$3 min 40 sec$t$, $t$Tue 19:38$t$, 4);
insert into public.device_calls
  (device_id, contact_name, contact_meta, direction, duration_label, called_label, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$Marcus Reed$t$, $t$Tactical Operations$t$, $t$in$t$, $t$48 sec$t$, $t$Mon 09:30$t$, 5);
insert into public.device_calls
  (device_id, contact_name, contact_meta, direction, duration_label, called_label, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000001$t$::uuid, $t$Duty Desk$t$, $t$Extension 1$t$, $t$out$t$, $t$1 min 12 sec$t$, $t$Mon 07:02$t$, 6);
insert into public.device_emails
  (device_id, from_name, from_addr, to_addr, subject, body, sent_label, unread, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Kwame Osei, MD$t$, $t$osei.k@cia.gov$t$, $t$hale.r@cia.gov$t$, $t$C-06 — Wednesday night$t$,
        $t$Richard,

The toxicology screen came back positive. I have not entered it into his official record, and I won't until you tell me to.

He keeps asking what he was tested for. I haven't answered. He doesn't seem to be acting, for whatever my opinion is worth.

How do you want to handle this?$t$, $t$Thu 07:46$t$, true, 1);
insert into public.device_emails
  (device_id, from_name, from_addr, to_addr, subject, body, sent_label, unread, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Richard Hale$t$, $t$hale.r@cia.gov$t$, $t$osei.k@cia.gov$t$, $t$Re: C-06 — Wednesday night$t$,
        $t$Nothing goes on his record. Suspend him effective today and tell him the cause remains classified with my office.

If he pushes, tell him the file is under internal review.$t$, $t$Thu 09:58$t$, true, 2);
insert into public.device_emails
  (device_id, from_name, from_addr, to_addr, subject, body, sent_label, unread, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Richard Hale$t$, $t$hale.r@cia.gov$t$, $t$legal-private@cia.gov$t$, $t$the envelope$t$,
        $t$Jean,

Don't pass the attached around, and don't tuck it away anywhere clever. Nothing has changed since 2019.

Open it the day after I'm gone. Not a moment before.

R$t$, $t$23:41$t$, true, 3);
insert into public.device_emails
  (device_id, from_name, from_addr, to_addr, subject, body, sent_label, unread, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Daniel Carter$t$, $t$carter.d@cia.gov$t$, $t$hale.r@cia.gov$t$, $t$Re: your travel$t$,
        $t$Richard,

There's nothing I'd put in writing, and nothing that can't wait until Thursday.

I know exactly how it looks. We haven't had an embassy there in six years, which is the exact reason someone needs to keep talking to them.

Dan$t$, $t$Tue 17:30$t$, true, 4);
insert into public.device_emails
  (device_id, from_name, from_addr, to_addr, subject, body, sent_label, unread, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Executive Office$t$, $t$exec-office@cia.gov$t$, $t$all-directors@cia.gov$t$, $t$Friday 9am — room change$t$,
        $t$Friday's directorate meeting has moved to the 6th floor conference room. Same time.

The usual room is being recarpeted, of all things. Sorry for the runaround.

Priya$t$, $t$Tue 11:45$t$, false, 5);
insert into public.device_emails
  (device_id, from_name, from_addr, to_addr, subject, body, sent_label, unread, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Security Training$t$, $t$no-reply@training.cia.gov$t$, $t$hale.r@cia.gov$t$, $t$Reminder: annual refresher overdue (3rd notice)$t$,
        $t$Our records show your annual security refresher is overdue.

The module takes about 40 minutes and can be completed at any workstation. Please complete it by the end of the month.

If you believe you have received this message in error, reply to this email.$t$, $t$Mon 06:00$t$, false, 6);
insert into public.device_emails
  (device_id, from_name, from_addr, to_addr, subject, body, sent_label, unread, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Victoria Morgan$t$, $t$morgan.v@cia.gov$t$, $t$hale.r@cia.gov$t$, $t$eastern desk$t$,
        $t$Two more divisions moved up to the line this week. We're still treating it as posturing, but that intel is eleven days old and I don't feel good relying on it.

If Daniel has been sitting in a room with these people, I need to know what was said. Asking strictly from an Ops standpoint.

V$t$, $t$Tue 09:12$t$, false, 7);
insert into public.device_emails
  (device_id, from_name, from_addr, to_addr, subject, body, sent_label, unread, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Tactical Operations$t$, $t$no-reply@tacops.cia.gov$t$, $t$hale.r@cia.gov$t$, $t$Q4 reconciliation closed$t$,
        $t$The Q4 reconciliation is now closed. All gear is accounted for.

Just a reminder: Tier III equipment stays with the teams and cannot leave without Director Reed's explicit signature for a sanctioned op.

No action required on your end.

— TacOps Automated Systems$t$, $t$Mon 08:02$t$, false, 8);
insert into public.device_emails
  (device_id, from_name, from_addr, to_addr, subject, body, sent_label, unread, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Dolores Ntim$t$, $t$ntim.d@cia.gov$t$, $t$floor-4-all@cia.gov$t$, $t$Marjorie's last day!!$t$,
        $t$After 31 years (!!) Marjorie is finally getting out of here.

Cake in the 4th floor kitchen Friday at 3. Card is going around with me — come find me if you haven't signed it yet.

No gifts, she was very firm about that, but she also said that twice, so.

Dee$t$, $t$Wed 15:08$t$, false, 9);
insert into public.device_emails
  (device_id, from_name, from_addr, to_addr, subject, body, sent_label, unread, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Facilities$t$, $t$no-reply@facilities.cia.gov$t$, $t$all-directors@cia.gov$t$, $t$Residence cover Thursday night$t$,
        $t$All,

Security coverage at the residence will drop between 22:00 Thursday and 04:00 Friday due to a training rotation. Everything returns to normal Friday morning.

No visitors are scheduled.

Facilities$t$, $t$Mon 16:20$t$, false, 10);
insert into public.device_files
  (device_id, folder, name, kind, body, image_url, size_label, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Photographs$t$, $t$AB-2009-langley.jpg$t$, $t$image$t$, null,
        $t$/photos/ab-2009-langley.png$t$, $t$1.4 MB$t$, 1);
insert into public.device_files
  (device_id, folder, name, kind, body, image_url, size_label, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Photographs$t$, $t$AB-2003-first-day.jpg$t$, $t$image$t$, null,
        $t$/photos/ab-2003-first-day.png$t$, $t$1.9 MB$t$, 2);
insert into public.device_files
  (device_id, folder, name, kind, body, image_url, size_label, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Photographs$t$, $t$AB-2011-outside-hq.jpg$t$, $t$image$t$, null,
        $t$/photos/ab-2011-outside-hq.png$t$, $t$1.8 MB$t$, 3);
insert into public.device_files
  (device_id, folder, name, kind, body, image_url, size_label, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Photographs$t$, $t$AB-2016-function.jpg$t$, $t$image$t$, null,
        $t$/photos/ab-2016-function.png$t$, $t$1.9 MB$t$, 4);
insert into public.device_files
  (device_id, folder, name, kind, body, image_url, size_label, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Photographs$t$, $t$dinner-oct.jpg$t$, $t$image$t$, null,
        $t$/photos/dinner-oct.png$t$, $t$2.0 MB$t$, 5);
insert into public.device_files
  (device_id, folder, name, kind, body, image_url, size_label, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Photographs$t$, $t$tahoe.jpg$t$, $t$image$t$, null,
        $t$/photos/tahoe.png$t$, $t$2.1 MB$t$, 6);
insert into public.device_files
  (device_id, folder, name, kind, body, image_url, size_label, sort_order)
values ($t$0c2a0008-0000-4000-8000-000000000002$t$::uuid, $t$Photographs$t$, $t$about-these.txt$t$, $t$doc$t$, $t$The four of us, and the kid standing on the end.

Twenty-five, and he'd already figured out what the rest of them were up to.$t$,
        null, $t$1 KB$t$, 7);

-- 4b. Evidence --------------------------------------------------------
-- Evidence cut from the case.
delete from public.evidence where id not in ($t$0c2a000b-0000-4000-8000-000000000001$t$::uuid, $t$0c2a000b-0000-4000-8000-000000000002$t$::uuid, $t$0c2a000b-0000-4000-8000-000000000003$t$::uuid, $t$0c2a000b-0000-4000-8000-000000000004$t$::uuid, $t$0c2a000b-0000-4000-8000-000000000005$t$::uuid, $t$0c2a000b-0000-4000-8000-000000000006$t$::uuid)
  and folder_id in (select id from public.folders where id in (
    $t$0c2a0002-0000-4000-8000-000000000003$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000002$t$::uuid));
insert into public.evidence (id, folder_id, title, body, image_url, kind, sort_order)
values ($t$0c2a000b-0000-4000-8000-000000000001$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000003$t$::uuid,
        $t$West glass, from inside$t$, $t$One hole, chest height. The cracks run from it, not towards it.$t$, $t$/scene/window-shots.webp$t$, $t$photo$t$, 1)
on conflict (id) do update set
  folder_id = excluded.folder_id, title = excluded.title,
  body = excluded.body, image_url = excluded.image_url,
  kind = excluded.kind, sort_order = excluded.sort_order;
insert into public.evidence (id, folder_id, title, body, image_url, kind, sort_order)
values ($t$0c2a000b-0000-4000-8000-000000000002$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000003$t$::uuid,
        $t$Recovered from the plaster$t$, $t$The round, out of the north wall. The headstamp is legible.$t$, $t$/scene/cartridge.png$t$, $t$photo$t$, 2)
on conflict (id) do update set
  folder_id = excluded.folder_id, title = excluded.title,
  body = excluded.body, image_url = excluded.image_url,
  kind = excluded.kind, sort_order = excluded.sort_order;
insert into public.evidence (id, folder_id, title, body, image_url, kind, sort_order)
values ($t$0c2a000b-0000-4000-8000-000000000003$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000002$t$::uuid,
        $t$A driving licence$t$, $t$HALE, RICHARD. 11 Halloran Ridge Road, Los Angeles. DOB 03/02/1961. No Agency identification of any kind, anywhere in it.$t$, null, $t$clue$t$, 3)
on conflict (id) do update set
  folder_id = excluded.folder_id, title = excluded.title,
  body = excluded.body, image_url = excluded.image_url,
  kind = excluded.kind, sort_order = excluded.sort_order;
insert into public.evidence (id, folder_id, title, body, image_url, kind, sort_order)
values ($t$0c2a000b-0000-4000-8000-000000000004$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000002$t$::uuid,
        $t$A doctor's card$t$, $t$SAMUEL PRICE, MD · Internal Medicine · By appointment only. A private physician, carried loose. Not the Agency's.$t$, null, $t$clue$t$, 4)
on conflict (id) do update set
  folder_id = excluded.folder_id, title = excluded.title,
  body = excluded.body, image_url = excluded.image_url,
  kind = excluded.kind, sort_order = excluded.sort_order;
insert into public.evidence (id, folder_id, title, body, image_url, kind, sort_order)
values ($t$0c2a000b-0000-4000-8000-000000000005$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000002$t$::uuid,
        $t$A photograph, not recent$t$, $t$Two men on a dock, neither looking at the camera. One is him, twenty years younger. The other has his back half turned.$t$, null, $t$clue$t$, 5)
on conflict (id) do update set
  folder_id = excluded.folder_id, title = excluded.title,
  body = excluded.body, image_url = excluded.image_url,
  kind = excluded.kind, sort_order = excluded.sort_order;
insert into public.evidence (id, folder_id, title, body, image_url, kind, sort_order)
values ($t$0c2a000b-0000-4000-8000-000000000006$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000002$t$::uuid,
        $t$A service call, unpaid$t$, $t$CASCADE GATE & FENCE. Gate motor, no charge, under warranty. Second visit. Dated 10 December, engineer's initials only.$t$, null, $t$note$t$, 6)
on conflict (id) do update set
  folder_id = excluded.folder_id, title = excluded.title,
  body = excluded.body, image_url = excluded.image_url,
  kind = excluded.kind, sort_order = excluded.sort_order;

-- 5. Who did it. Admin-only; settle_case() reads it. -------------------
insert into public.storyline_solutions
  (storyline_id, culprit_folder_id, closing_text)
values ($t$0c2a0001-0000-4000-8000-000000000001$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000006$t$::uuid,
        $t$Daniel Carter.

He flew home on his own passport on the eighth and never said where he had been. The rifle that went through the President's window left the armory on a liaison tasking raised against his own standing authority, and the entry was amended the next morning onto a date he could prove he was out of the country for. That was the point of it.

Marcus Reed signed a false count to cover six men on a different night, and has been the obvious answer since the first morning. He is not the answer.

As for why: the chair was never going to be one of the four. Richard Hale had spent more than twenty years quietly bringing somebody up and keeping him off every list — no next of kin on file, every posting signed off by Hale himself, and the same private doctor as Hale in the wallet on the table. Ethan Cole found it and decided to say nothing. Daniel Carter found it and decided otherwise.

The President is alive. He was never in the chair.$t$)
on conflict (storyline_id) do update set
  culprit_folder_id = excluded.culprit_folder_id,
  closing_text = excluded.closing_text;

commit;
