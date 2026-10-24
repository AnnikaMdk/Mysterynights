-- Part 1b of the seed. Run in order: 1a, 1b, 1c, then part 2.
begin;

insert into public.folders
  (id, storyline_id, title, subject, kind, cover_label, is_suspect,
   interview_group, interview_intro, interview_figure_url,
   interview_room_url, interview_summary, interview_decline,
   sort_order)
values ($t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Cole, Ethan$t$, $t$Director of Cyber Operations$t$,
        $t$person$t$, $t$PERSONNEL · CYB-01$t$,
        true,
        $t$heads$t$, $t$He's in a suit that doesn't fit him this week. He hasn't slept.$t$,
        $t$/interview/cole-figure.png$t$, null,
        $t$You spoke to Cole. He has not slept, and he is ashamed of himself.

He says he has never taken anything. He sat down at his desk one night and
woke up in the medical wing, and the only thing he remembers is a drink
somebody handed him.

He says he found out something he was not supposed to know. He would not say
how, and would not say it in that room.

He called the President in the middle of the night because something on his
machine had been open that he had not opened.$t$,
        $t$"I can’t answer that. I’m sorry."$t$, 7)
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
values ($t$0c2a0003-0000-4000-8000-000000000701$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 1,
        $t$Service record$t$,
        $t$COLE, Ethan Marsh. Director of Cyber Operations.

Operational name: HALFLIGHT.

Personnel code 173.

Eight years in the job. Assigned workstation: C-06.

He is in charge of every attack the Agency makes on somebody else's
machines.

SUSPENDED · Thursday, December 10, while he is reviewed. The reason is held
back on the orders of the President's office.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
insert into public.folder_pages (id, folder_id, page_order, heading, content)
values ($t$0c2a0003-0000-4000-8000-000000000702$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 2,
        $t$Personnel summary$t$,
        $t$COLE, Ethan Marsh · Director of Cyber Operations · Code 173

With the Agency since 2018. In post eight years.

Clearance: Directorate, still held. Status: SUSPENDED, December 10, while he
is reviewed.

Assigned workstation C-06. His badge was taken the same morning, and the
machine was taken with it.

No commendations. No disciplinary record before this one.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
insert into public.folder_pages (id, folder_id, page_order, heading, content)
values ($t$0c2a0003-0000-4000-8000-000000000703$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 3,
        $t$Medical, latest$t$,
        $t$Last examination: December 10, 2026. Agency medical wing. Not a booked one.

Examining physician: J. Harlow, MD.

Fitness: held back while he is reviewed.

FINDINGS WITHHELD. The full record is on the medical terminal. It asks a
security question before it opens.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
delete from public.folder_pages
 where folder_id = $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid and page_order > 3;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000701$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 1,
        $t$You got suspended on Thursday.$t$,
        $t$"I failed a test. I sat down at my desk Wednesday around eight and woke up in the medical wing. They're saying I took something. I didn't take anything. I've never taken anything."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000007011$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000701$t$::uuid, 1, $t$So how did it get into you?$t$, $t$"That's what I've been asking for two days."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000007012$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000701$t$::uuid, 2, $t$Everybody says that.$t$, $t$"Yeah. I'm sure they do."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000007013$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000701$t$::uuid, 3, $t$Did you eat or drink anything that night?$t$, $t$"Coffee. Somebody brought me a coffee. I can't remember who, and I've tried."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000701$t$::uuid and sort_order > 3;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000702$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 2,
        $t$Did anybody come see you last week?$t$,
        $t$"Daniel Carter stopped by one night. Wanted to talk about the succession. I told him there was nothing to talk about."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000007021$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000702$t$::uuid, 1, $t$Nothing to talk about?$t$, $t$"Not for me, there isn't."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000007022$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000702$t$::uuid, 2, $t$Which night?$t$, $t$"Tuesday, I think. Or Wednesday. It's all run together. Wednesday."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000007023$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000702$t$::uuid, 3, $t$Why say that to him?$t$, $t$"Because I wanted him out of my office."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000702$t$::uuid and sort_order > 3;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000703$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 3,
        $t$Who takes over the chair?$t$,
        $t$"Not me."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000007031$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000703$t$::uuid, 1, $t$Why not?$t$, $t$"Because I found out something I wasn't supposed to, and it made the whole race look stupid."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000007032$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000703$t$::uuid, 2, $t$What did you find out?$t$, $t$"Ask the President. He knows I know."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000007033$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000703$t$::uuid, 3, $t$How did you find it?$t$, $t$"I'm not answering that in a room with a recorder in it."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000703$t$::uuid and sort_order > 3;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000704$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 4,
        $t$What was on your screen Wednesday night?$t$,
        $t$"Work."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000007041$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000704$t$::uuid, 1, $t$The President's traffic?$t$, $t$"I'd like to stop."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000007042$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000704$t$::uuid, 2, $t$We've seen the window log.$t$, $t$"Then you know more about that night than I do."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000007043$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000704$t$::uuid, 3, $t$Was there anything on it worth taking?$t$, $t$"Everything on my screen is worth taking. That's why it locks."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000704$t$::uuid and sort_order > 3;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000705$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 5,
        $t$You texted the President at 1:44 Friday morning.$t$,
        $t$"From my own phone. They took my work one when they suspended me."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000007051$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000705$t$::uuid, 1, $t$What did you mean, somebody's been in your machine?$t$, $t$"Exactly what it sounds like. Something was open that I didn't open."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000007052$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000705$t$::uuid, 2, $t$Why were you up at that hour?$t$, $t$"I'd been sitting in the dark all night trying to work out who'd been at my desk. I got as far as knowing somebody had."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000007053$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000705$t$::uuid, 3, $t$Why call him twice?$t$, $t$"Because he didn't pick up. He always picks up."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000705$t$::uuid and sort_order > 3;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000706$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 6,
        $t$Where were you today?$t$,
        $t$"At home. I am suspended. I came in because they called me."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000706$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000707$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 7,
        $t$Who do you think did it?$t$,
        $t$"Somebody who knew what my screen looks like. That is as far as I have got."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000707$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000708$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 8,
        $t$Do you want the chair?$t$,
        $t$"God, no. I said that to Daniel and I meant it."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000708$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000709$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 9,
        $t$How long have you worked here?$t$,
        $t$"Eight years. All of it in Cyber."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000709$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000710$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 10,
        $t$What was the President like?$t$,
        $t$"He answers. Whatever hour it is, he answers. That is why Friday was strange."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000007101$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000710$t$::uuid, 1, $t$What happened on Friday?$t$, $t$"I tried to call him in the night. He didn't answer. He always answers."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000710$t$::uuid and sort_order > 1;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000711$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 11,
        $t$Why should we believe you?$t$,
        $t$"You have no reason to. I would not, in your chair."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000711$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000712$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 12,
        $t$Can you prove it?$t$,
        $t$"No. That is the whole problem, isn’t it."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000712$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000713$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 13,
        $t$What happens now?$t$,
        $t$"Review. Then either a job or no job. Nobody has said which."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000713$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000714$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 14,
        $t$Are you lying to us?$t$,
        $t$"I have not taken anything in my life. That is the only thing I am sure of today."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000714$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000715$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 15,
        $t$Do you trust the other directors?$t$,
        $t$"I did not think about it until last week. Now I think about it constantly."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000715$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000716$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 16,
        $t$Hello$t$,
        $t$"Hello. Sorry — do I sit?"$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000716$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000717$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 17,
        $t$Hi$t$,
        $t$"Hi."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000717$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000718$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 18,
        $t$How are you?$t$,
        $t$"I have not slept since Wednesday. Other than that."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000718$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000719$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 19,
        $t$Who are you?$t$,
        $t$"Ethan Cole. Cyber. Suspended Cyber."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000719$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000720$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 20,
        $t$What is your name?$t$,
        $t$"Cole. Ethan."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000720$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000721$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 21,
        $t$Do you know why you are here?$t$,
        $t$"No. Nobody tells me anything now, which is new."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000721$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000722$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 22,
        $t$Would you like some water?$t$,
        $t$"Please. Thank you."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000722$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000723$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 23,
        $t$Thank you for coming in.$t$,
        $t$"I did not have anything else on."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000723$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000724$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 24,
        $t$Did you do it?$t$,
        $t$"No. I've never fired a gun outside a range. And I liked him."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000724$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000725$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid, 25,
        $t$Did you shoot at the President?$t$,
        $t$"No. I was trying to reach him. Why would I do that and then shoot at him?"$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000725$t$::uuid and sort_order > 0;
delete from public.interview_questions
 where folder_id = $t$0c2a0002-0000-4000-8000-000000000007$t$::uuid and sort_order > 25;

-- Blake, Adrian  (files/14-blake.md, 3 pages)
insert into public.folders
  (id, storyline_id, title, subject, kind, cover_label, is_suspect,
   interview_group, interview_intro, interview_figure_url,
   interview_room_url, interview_summary, interview_decline,
   sort_order)
values ($t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Blake, Adrian$t$, $t$Head of Home Security$t$,
        $t$person$t$, $t$PERSONNEL · HS-01$t$,
        true,
        $t$staff$t$, $t$He's early. He's been waiting outside the door.$t$,
        $t$/interview/blake-figure.png$t$, null,
        $t$You spoke to Blake. Early, polite, and not once straight about the President —
he went around the question every single time.

He took a call late that night from a man he would not name while that man
cannot speak for himself. Something the man wanted put in writing. It was
done.

None of this surprised him.

He counted the people in this building who want what the President has, and
would not pick one of them.$t$,
        $t$"I can’t answer that."$t$, 8)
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
values ($t$0c2a0003-0000-4000-8000-000000000801$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 1,
        $t$Service record$t$,
        $t$BLAKE, Adrian. Head of Home Security.

Operational name: KEYSTONE.

Personnel code 205.

Joined the Agency in 2003.

Six postings, all inside the country. Every one of them approved at
Directorate level.

In charge of building access, badges and doors.

Approving officer on file: withheld.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
insert into public.folder_pages (id, folder_id, page_order, heading, content)
values ($t$0c2a0003-0000-4000-8000-000000000802$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 2,
        $t$Personnel summary$t$,
        $t$BLAKE, Adrian · Head of Home Security · Code 205

With the Agency since 2003. Six postings, all inside the country.

Clearance: Directorate. Status: active.

Doors, badges and building access. Nothing operational, nothing abroad, and
nothing that would ever put him in a room with the other four.

Every posting approved at Directorate level. The officer who approved them is
not named.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
insert into public.folder_pages (id, folder_id, page_order, heading, content)
values ($t$0c2a0003-0000-4000-8000-000000000803$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 3,
        $t$Medical, latest$t$,
        $t$Last examination: October 2, 2026.

Examining physician: not one of ours. He sees a private doctor, and has done
for as long as this file goes back.

Fitness: cleared. No restrictions.

FINDINGS WITHHELD. The full record is on the medical terminal. It asks a
security question before it opens.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
delete from public.folder_pages
 where folder_id = $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid and page_order > 3;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000801$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 1,
        $t$How well do you know the President?$t$,
        $t$"I work Home Security. Doors and badges. I don't imagine the President of this Agency has much reason to know my name."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000008011$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000801$t$::uuid, 1, $t$He texted you happy birthday at midnight.$t$, $t$"Is there a question in there?"$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000008012$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000801$t$::uuid, 2, $t$You're being modest.$t$, $t$"I'm being accurate."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000008013$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000801$t$::uuid, 3, $t$Nobody around here seems to know much about you.$t$, $t$"That's the job."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000801$t$::uuid and sort_order > 3;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000802$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 2,
        $t$Where were you Thursday night?$t$,
        $t$"Home. Took a call a little after midnight, then went to bed."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000008021$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000802$t$::uuid, 1, $t$Who called?$t$, $t$"Somebody I'd rather not name while he can't speak for himself."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000008022$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000802$t$::uuid, 2, $t$What was the call about?$t$, $t$"Something he wanted to put in writing. He said it was done."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000008023$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000802$t$::uuid, 3, $t$That's a long call to take before bed.$t$, $t$"Eleven minutes. You've got his phone, so you already knew that."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000802$t$::uuid and sort_order > 3;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000803$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 3,
        $t$Were you expecting this?$t$,
        $t$"Expecting what? Nobody's told me anything."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000008031$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000803$t$::uuid, 1, $t$You don't seem surprised.$t$, $t$"I've been told to expect things for a long time."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000008032$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000803$t$::uuid, 2, $t$Something happened to the President.$t$, $t$"Then whoever did it gets found. I'd do it myself if they'd let me."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000008033$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000803$t$::uuid, 3, $t$Do you want the chair?$t$, $t$"Nobody's offered me a chair."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000008034$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000803$t$::uuid, 4, $t$Somebody has been keeping you off every list for twenty years.$t$, $t$"Yes."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000008035$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000803$t$::uuid, 5, $t$Do you know why?$t$, $t$"I know exactly why. I'm not going to say it to two people I met this morning, and he would not thank me for it."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000803$t$::uuid and sort_order > 5;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000804$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 4,
        $t$Who in this building would want to hurt him?$t$,
        $t$"Four people want what he has. I don't know that any of them would hurt him to get it."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000008041$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000804$t$::uuid, 1, $t$Four?$t$, $t$"Operations. Tactical. International. Cyber. Count them."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000008042$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000804$t$::uuid, 2, $t$That's a lot of insight for a guy who checks doors.$t$, $t$"You learn things standing next to doors."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000008043$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000804$t$::uuid, 3, $t$Which one of them?$t$, $t$"That's your job. I'm not taking it off you."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000804$t$::uuid and sort_order > 3;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000805$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 5,
        $t$Where were you today?$t$,
        $t$"In the building from six. Badges, doors, and a lift that has been failing since Tuesday."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000805$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000806$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 6,
        $t$Who do you think did it?$t$,
        $t$"Four people want what he has. I am not going to turn that into a name for you."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000806$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000807$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 7,
        $t$Do you want the chair?$t$,
        $t$"Nobody has offered me a chair."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000807$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000808$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 8,
        $t$How long have you worked here?$t$,
        $t$"Since 2003."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000808$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000809$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 9,
        $t$What was the President like?$t$,
        $t$"I would not know him well enough to say."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000809$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000810$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 10,
        $t$Why should we believe you?$t$,
        $t$"Check the door logs. I cannot make them say anything, which is rather the point of them."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000810$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000811$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 11,
        $t$Can you prove it?$t$,
        $t$"Everything I do leaves a badge record. Pull it."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000811$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000812$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 12,
        $t$What happens now?$t$,
        $t$"Whoever did it gets found. I would do it myself if they let me."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000812$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000813$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 13,
        $t$Are you lying to us?$t$,
        $t$"No. I am being careful, which looks the same from where you are sitting."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000813$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000814$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 14,
        $t$Do you trust the other directors?$t$,
        $t$"They are the four heads of this Agency. It is not my place to have an opinion."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000814$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000815$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 15,
        $t$Hello$t$,
        $t$"Good morning. I was told eleven; I have been outside since half past ten."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000815$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000816$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 16,
        $t$Hi$t$,
        $t$"Hello."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000816$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000817$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 17,
        $t$How are you?$t$,
        $t$"Well, thank you."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000817$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000818$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 18,
        $t$Who are you?$t$,
        $t$"Adrian Blake. Home Security. Doors and badges."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000818$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000819$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 19,
        $t$What is your name?$t$,
        $t$"Blake."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000819$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000820$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 20,
        $t$Do you know why you are here?$t$,
        $t$"Nobody has told me anything. I assumed you would."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000820$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000821$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 21,
        $t$Would you like some water?$t$,
        $t$"No, thank you. I have the afternoon."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000821$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000822$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 22,
        $t$Thank you for coming in.$t$,
        $t$"Not at all."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000822$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000823$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 23,
        $t$Did you do it?$t$,
        $t$"No."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000823$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000824$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid, 24,
        $t$Did you shoot at the President?$t$,
        $t$"No. I would never. Not him."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000824$t$::uuid and sort_order > 0;
delete from public.interview_questions
 where folder_id = $t$0c2a0002-0000-4000-8000-000000000008$t$::uuid and sort_order > 24;

-- Ward, Naomi  (files/20-ward.md, 3 pages)
insert into public.folders
  (id, storyline_id, title, subject, kind, cover_label, is_suspect,
   interview_group, interview_intro, interview_figure_url,
   interview_room_url, interview_summary, interview_decline,
   sort_order)
values ($t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Ward, Naomi$t$, $t$Forensics$t$,
        $t$person$t$, $t$STAFF · FOR$t$,
        false,
        $t$staff$t$, $t$She's got the report open before you sit down.$t$,
        null, null,
        $t$You spoke to Ward. She had the report open before you sat down and no interest
in anything else.

One shot, from the ridge across the canyon, nine hundred yards out. It went
through the glass and into the plaster behind an empty chair.

No blood and no body. Somebody fired on the assumption that he was sitting in
it. The round is Tier III, which in this Agency means tactical and nowhere
else.

The round is restricted. In this Agency only one part of the building holds
them.

She gave you a window for when it happened, and said the house itself agrees
with her.$t$,
        $t$"That is outside what I can tell you."$t$, 9)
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
values ($t$0c2a0003-0000-4000-8000-000000000901$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 1,
        $t$Staff record$t$,
        $t$WARD, Naomi. Senior forensic examiner.

Sent to work with the Investigation Section by order, Friday December 11.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
insert into public.folder_pages (id, folder_id, page_order, heading, content)
values ($t$0c2a0003-0000-4000-8000-000000000902$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 2,
        $t$Staff summary$t$,
        $t$WARD, Naomi · Senior forensic examiner.

With the Agency since 2011. Sent to work with the Investigation Section by
order, Friday December 11.

Clearance: Section. Status: active.

She signs her own reports. She will not sign anybody else's.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
insert into public.folder_pages (id, folder_id, page_order, heading, content)
values ($t$0c2a0003-0000-4000-8000-000000000903$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 3,
        $t$Medical, latest$t$,
        $t$Last examination: September 8, 2026. Agency medical wing.

Fitness: cleared. No restrictions.

Nothing further on file.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
delete from public.folder_pages
 where folder_id = $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid and page_order > 3;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000901$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 1,
        $t$What happened in that room?$t$,
        $t$"One round, through the west glass, chest height, and into the plaster behind the chair. No blood, no body, nothing to examine but a hole at each end."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000009011$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000901$t$::uuid, 1, $t$So nobody was hit?$t$, $t$"Nobody was in the chair. Somebody went to a great deal of trouble on the assumption that he was."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000009012$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000901$t$::uuid, 2, $t$Where was it fired from?$t$, $t$"The angle puts your shooter on the ridge across the canyon. Call it nine hundred yards."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000009013$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000901$t$::uuid, 3, $t$Could he have moved after?$t$, $t$"Not out of a chair he was never in. There is no second set of anything in that room."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000901$t$::uuid and sort_order > 3;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000902$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 2,
        $t$What kind of weapon?$t$,
        $t$"The round is Tier III. Restricted. You can't go buy one. In this Agency they sit with the tactical teams and nowhere else."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000902$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000903$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 3,
        $t$When did it happen?$t$,
        $t$"Between two-thirty and three-fifteen. His house sensor stops at three, and I've got no reason to argue with it."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000009031$t$::uuid, $t$0c2a000d-0000-4000-8000-000000000903$t$::uuid, 1, $t$So the sensor stopped because of the shot?$t$, $t$"The sensor stopped. That is all it did. I am not going to tell you why, because I do not know."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000903$t$::uuid and sort_order > 1;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000904$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 4,
        $t$Where were you today?$t$,
        $t$"The lab, and the ridge across that canyon with a rangefinder."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000904$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000905$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 5,
        $t$Who do you think did it?$t$,
        $t$"I do not deal in who. I deal in from where, with what, and when."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000905$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000906$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 6,
        $t$How long have you worked here?$t$,
        $t$"Since 2011."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000906$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000907$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 7,
        $t$What was the President like?$t$,
        $t$"I have never met the man. I have measured his sitting room."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000907$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000908$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 8,
        $t$Why should we believe you?$t$,
        $t$"Do not. Read the report and find the error."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000908$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000909$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 9,
        $t$Can you prove it?$t$,
        $t$"That is the only kind of statement I make."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000909$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000910$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 10,
        $t$What happens now?$t$,
        $t$"I write it up and sign it. What you do with it is your end."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000910$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000911$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 11,
        $t$Are you lying to us?$t$,
        $t$"I would lose my ticket. No."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000911$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000912$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 12,
        $t$Could it have been from inside the room?$t$,
        $t$"No. Nine hundred yards, and the glass says which side it came from."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000912$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000913$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 13,
        $t$Hello$t$,
        $t$"Afternoon. I have the report here, so we can start with it if you like."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000913$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000914$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 14,
        $t$Hi$t$,
        $t$"Hello."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000914$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000915$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 15,
        $t$How are you?$t$,
        $t$"Fine. The canyon was cold."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000915$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000916$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 16,
        $t$Who are you?$t$,
        $t$"Naomi Ward. Senior forensic examiner, attached to your section by order."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000916$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000917$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 17,
        $t$What is your name?$t$,
        $t$"Ward."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000917$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000918$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 18,
        $t$Do you know why you are here?$t$,
        $t$"To tell you what the scene says. Not what it means."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000918$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000919$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 19,
        $t$Would you like some water?$t$,
        $t$"No. Shall we?"$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000919$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000920$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 20,
        $t$Thank you for coming in.$t$,
        $t$"It is the job."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000920$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000921$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 21,
        $t$Where were you on Thursday night?$t$,
        $t$"Asleep. They rang me at six on Friday morning."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000921$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000922$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 22,
        $t$Where were you on Wednesday night?$t$,
        $t$"At home. I had no reason to be in that building until Friday."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000922$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000000923$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid, 23,
        $t$Did you do it?$t$,
        $t$"I examine scenes. I do not make them."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000000923$t$::uuid and sort_order > 0;
delete from public.interview_questions
 where folder_id = $t$0c2a0002-0000-4000-8000-000000000009$t$::uuid and sort_order > 23;

-- Menon, Ravi  (files/21-menon.md, 3 pages)
insert into public.folders
  (id, storyline_id, title, subject, kind, cover_label, is_suspect,
   interview_group, interview_intro, interview_figure_url,
   interview_room_url, interview_summary, interview_decline,
   sort_order)
values ($t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, $t$0c2a0001-0000-4000-8000-000000000001$t$::uuid,
        $t$Menon, Ravi$t$, $t$Chief Scientist, IT$t$,
        $t$person$t$, $t$STAFF · IT$t$,
        false,
        $t$staff$t$, $t$He talks faster than you can write.$t$,
        null, null,
        $t$You spoke to Menon. He talks faster than you can write, and he is certain of
all of it.

He pulled the night's window log off Cole's console and left it on your desk.

Cole went onto that floor and did not come off it on his own feet. One other
badge came and went while he was down — senior enough that the door records a
grade and no name.

The copy of the President's traffic you are reading came off Cole's machine,
and there is something written into it that no relay puts there. Somebody ran
a search against the President and got an answer back.$t$,
        $t$"Can’t help you there."$t$, 10)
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
values ($t$0c2a0003-0000-4000-8000-000000001001$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 1,
        $t$Staff record$t$,
        $t$MENON, Ravi. Chief Scientist, Information Technology.

Runs the Agency's own machines. Recovered console C-06 on Friday December 11.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
insert into public.folder_pages (id, folder_id, page_order, heading, content)
values ($t$0c2a0003-0000-4000-8000-000000001002$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 2,
        $t$Staff summary$t$,
        $t$MENON, Ravi · Chief Scientist, Information Technology.

With the Agency since 2009. Runs the Agency's own machines. That is a
different job from attacking somebody else's.

Clearance: Section. Status: active.

Recovered console C-06 on Friday December 11, on a written order. He kept a
copy of it.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
insert into public.folder_pages (id, folder_id, page_order, heading, content)
values ($t$0c2a0003-0000-4000-8000-000000001003$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 3,
        $t$Medical, latest$t$,
        $t$Last examination: July 21, 2026. Agency medical wing.

Fitness: cleared. Desk work, which is all he has ever done.

Nothing further on file.$t$)
on conflict (id) do update set
  folder_id = excluded.folder_id, page_order = excluded.page_order,
  heading = excluded.heading, content = excluded.content;
delete from public.folder_pages
 where folder_id = $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid and page_order > 3;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001001$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 1,
        $t$What did you pull off Director Cole's machine?$t$,
        $t$"The window log for Wednesday night. Everything he opened, everything he closed, and when. It's on your desk. Read it the way the machine would."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001001$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001002$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 2,
        $t$Who was on the Cyber floor that night?$t$,
        $t$"Cole badged in at 7:55 and never badged out — they carried him out at ten past eleven. One other badge came through that door at 9:24 and left at 10:21. Directorate level. That door doesn't log a name for a directorate badge. Just the grade."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001002$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001003$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 3,
        $t$Where did our copy of the President's traffic come from?$t$,
        $t$"Off C-06. Cole's machine. We seized it Thursday when they suspended him, and the traffic file you're reading is what was on it."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000010031$t$::uuid, $t$0c2a000d-0000-4000-8000-000000001003$t$::uuid, 1, $t$So it isn't the Agency's copy?$t$, $t$"It's a copy of the Agency's copy, with one difference. There's a line in there with a resolved address on it. No relay writes that field. A tracer does."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000010032$t$::uuid, $t$0c2a000d-0000-4000-8000-000000001003$t$::uuid, 2, $t$Meaning what?$t$, $t$"Meaning somebody ran a resolver against the President's traffic and got an answer. It wasn't us, and it wasn't him."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
insert into public.interview_replies (id, question_id, sort_order, reply, response)
values ($t$0c2a000e-0000-4000-8000-000000010033$t$::uuid, $t$0c2a000d-0000-4000-8000-000000001003$t$::uuid, 3, $t$Who?$t$, $t$"It was running on Cole's box. Whether it was Cole sitting at it is your problem, not mine."$t$)
on conflict (id) do update set question_id = excluded.question_id,
  sort_order = excluded.sort_order, reply = excluded.reply,
  response = excluded.response;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001003$t$::uuid and sort_order > 3;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001004$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 4,
        $t$How many people carry a directorate badge?$t$,
        $t$"Six. The four heads, the President, and Adrian Blake. And the President doesn't come into the building."$t$, false)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001004$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001005$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 5,
        $t$Where were you today?$t$,
        $t$"In a cupboard on the Cyber floor with somebody else’s machine. Happily, since you ask."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001005$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001006$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 6,
        $t$Who do you think did it?$t$,
        $t$"Machines, I can tell you about. People I am no better at than you."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001006$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001007$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 7,
        $t$How long have you worked here?$t$,
        $t$"Long enough that the building was a different colour."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001007$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001008$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 8,
        $t$What was the President like?$t$,
        $t$"I have had four emails from him in nine years. All four were one line long and all four were right."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001008$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001009$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 9,
        $t$Why should we believe you?$t$,
        $t$"Because everything I have given you has a timestamp on it that I did not write."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001009$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001010$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 10,
        $t$Can you prove it?$t$,
        $t$"That is what a log is."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001010$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001011$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 11,
        $t$What happens now?$t$,
        $t$"You read it the way the machine would, and then it will be obvious, and then you will tell me you knew."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001011$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001012$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 12,
        $t$Are you lying to us?$t$,
        $t$"No, and I would be bad at it."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001012$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001013$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 13,
        $t$Do you think Cole did it?$t$,
        $t$"I think Ethan could not lie about a machine if his job depended on it. Which, as of Thursday, it does."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001013$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001014$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 14,
        $t$Hello$t$,
        $t$"Hello, hello. Right — what are we doing?"$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001014$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001015$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 15,
        $t$Hi$t$,
        $t$"Hello."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001015$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001016$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 16,
        $t$How are you?$t$,
        $t$"Underslept and over-interested. The usual."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001016$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001017$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 17,
        $t$Who are you?$t$,
        $t$"Ravi Menon. Chief Scientist, Information Technology, which means I look after the machines nobody thanks me for."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001017$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001018$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 18,
        $t$What is your name?$t$,
        $t$"Menon. Doctor, if you are being formal, which nobody here ever is."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001018$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001019$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 19,
        $t$Do you know why you are here?$t$,
        $t$"You have a console with somebody else’s evening on it and you would like it explained."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001019$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001020$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 20,
        $t$Would you like some water?$t$,
        $t$"No, I have had three coffees. Can you tell?"$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001020$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001021$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 21,
        $t$Thank you for coming in.$t$,
        $t$"I came at a run. This is the most interesting thing to happen to that floor in nine years."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001021$t$::uuid and sort_order > 0;
insert into public.interview_questions
  (id, folder_id, sort_order, question, answer, hidden)
values ($t$0c2a000d-0000-4000-8000-000000001022$t$::uuid, $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid, 22,
        $t$Did you do it?$t$,
        $t$"Me? I need a ticket to change a printer cartridge."$t$, true)
on conflict (id) do update set folder_id = excluded.folder_id,
  sort_order = excluded.sort_order, question = excluded.question,
  answer = excluded.answer, hidden = excluded.hidden;
delete from public.interview_replies
 where question_id = $t$0c2a000d-0000-4000-8000-000000001022$t$::uuid and sort_order > 0;
delete from public.interview_questions
 where folder_id = $t$0c2a0002-0000-4000-8000-000000000010$t$::uuid and sort_order > 22;

-- Ruiz, Hector  (files/22-ruiz.md, 3 pages)

commit;
