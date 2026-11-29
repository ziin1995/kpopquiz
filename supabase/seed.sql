-- 샘플 퀴즈(영문): 오늘(KST) 날짜로 7문제를 공개 상태로 넣습니다.
-- ⚠ 다시 실행하면 오늘 퀴즈의 문제를 새로 만들므로, 오늘 이미 플레이한 기록의 답이 지워집니다.
-- 형식: 각 정답 = [영문 라벨(화면 표시), 별칭...]
do $$
declare
  v_quiz uuid; v_prompt uuid; v_pos int := 0; v_pr jsonb; v_ans jsonb;
  data jsonb := $json$
  [
    {"text": "Name a member of BTS",
     "answers": [["RM","알엠","김남준","Kim Namjoon","Rap Monster"],["Jin","진","김석진","Kim Seokjin"],["Suga","슈가","민윤기","Min Yoongi","Agust D"],
                 ["j-hope","제이홉","정호석","Jung Hoseok"],["Jimin","지민","박지민","Park Jimin"],["V","뷔","김태형","Kim Taehyung"],["Jungkook","정국","전정국","Jeon Jungkook","JK"]]},
    {"text": "Name a member of BLACKPINK",
     "answers": [["Jisoo","지수","김지수"],["Jennie","제니","김제니","Jennie Kim"],["Rosé","로제","Rose","박채영","Park Chaeyoung"],["Lisa","리사","라리사","Lalisa"]]},
    {"text": "Name a member of TWICE",
     "answers": [["Nayeon","나연","임나연"],["Jeongyeon","정연","유정연"],["Momo","모모","Hirai Momo"],["Sana","사나","Minatozaki Sana"],
                 ["Jihyo","지효","박지효"],["Mina","미나","Myoui Mina"],["Dahyun","다현","김다현"],["Chaeyoung","채영","손채영"],["Tzuyu","쯔위","Chou Tzuyu"]]},
    {"text": "Name a member of SEVENTEEN",
     "answers": [["S.Coups","에스쿱스","최승철","Choi Seungcheol"],["Jeonghan","정한","윤정한"],["Joshua","조슈아","홍지수"],["Jun","준","문준휘","Wen Junhui"],
                 ["Hoshi","호시","권순영"],["Wonwoo","원우","전원우"],["Woozi","우지","이지훈"],["DK","도겸","Dokyeom","이석민"],
                 ["Mingyu","민규","김민규"],["The8","디에잇","Minghao","서명호"],["Seungkwan","승관","부승관"],["Vernon","버논","최한솔","Hansol"],["Dino","디노","이찬","Lee Chan"]]},
    {"text": "Name a member of aespa",
     "answers": [["Karina","카리나","유지민"],["Giselle","지젤","Aeri","우치나가 에리"],["Winter","윈터","김민정"],["Ningning","닝닝","Ning Yizhuo"]]},
    {"text": "Name a member of IVE",
     "answers": [["Yujin","안유진","유진","An Yujin"],["Gaeul","가을","김가을"],["Rei","레이","Naoi Rei"],["Wonyoung","장원영","원영","Jang Wonyoung"],
                 ["Liz","리즈","김지원"],["Leeseo","이서","이현서"]]},
    {"text": "Name a group that debuted under SM Entertainment",
     "answers": [["H.O.T.","에이치오티"],["S.E.S.","에스이에스"],["Shinhwa","신화"],["TVXQ","동방신기","DBSK","Tohoshinki"],
                 ["Super Junior","슈퍼주니어","SuJu","슈주"],["Girls' Generation","소녀시대","SNSD","소시"],["SHINee","샤이니"],
                 ["f(x)","에프엑스"],["EXO","엑소"],["Red Velvet","레드벨벳"],["NCT","엔시티"],["NCT 127","엔시티127"],
                 ["NCT DREAM","엔시티드림"],["WayV","웨이션브이","威神V"],["aespa","에스파"],["RIIZE","라이즈"],
                 ["NCT WISH","엔시티위시"],["Hearts2Hearts","하츠투하츠"]]}
  ]
  $json$;
begin
  insert into kq_quizzes(quiz_date, title, published)
  values (public.kq_today_kst(), 'Sample · Name the member', true)
  on conflict (quiz_date) do update set title = excluded.title, published = true
  returning id into v_quiz;

  delete from kq_prompts where quiz_id = v_quiz;

  for v_pr in select * from jsonb_array_elements(data) loop
    v_pos := v_pos + 1;
    insert into kq_prompts(quiz_id, position, text) values (v_quiz, v_pos, v_pr->>'text') returning id into v_prompt;
    for v_ans in select * from jsonb_array_elements(v_pr->'answers') loop
      insert into kq_answers(prompt_id, label, aliases)
      values (v_prompt, v_ans->>0, coalesce(array(select jsonb_array_elements_text(v_ans) offset 1), '{}'));
    end loop;
  end loop;
end $$;
