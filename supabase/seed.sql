-- 샘플 퀴즈: 오늘(KST) 날짜로 7문제를 공개 상태로 넣습니다. 여러 번 실행해도 안전합니다.
-- 형식: 각 정답 = [라벨, 별칭...]
do $$
declare
  v_quiz uuid; v_prompt uuid; v_pos int := 0; v_pr jsonb; v_ans jsonb;
  data jsonb := $json$
  [
    {"text": "BTS 멤버를 한 명 대세요",
     "answers": [["RM","알엠","김남준","랩몬스터"],["진","Jin","김석진"],["슈가","Suga","민윤기","어거스트디","Agust D"],
                 ["제이홉","j-hope","정호석"],["지민","Jimin","박지민"],["뷔","V","김태형"],["정국","Jungkook","전정국"]]},
    {"text": "BLACKPINK 멤버를 한 명 대세요",
     "answers": [["지수","Jisoo","김지수"],["제니","Jennie","김제니"],["로제","Rosé","Rose","박채영"],["리사","Lisa","라리사"]]},
    {"text": "TWICE 멤버를 한 명 대세요",
     "answers": [["나연","Nayeon","임나연"],["정연","Jeongyeon","유정연"],["모모","Momo","히라이모모"],["사나","Sana","미나토자키사나"],
                 ["지효","Jihyo","박지효"],["미나","Mina","묘이미나"],["다현","Dahyun","김다현"],["채영","Chaeyoung","손채영"],["쯔위","Tzuyu","저우쯔위"]]},
    {"text": "SEVENTEEN 멤버를 한 명 대세요",
     "answers": [["에스쿱스","S.Coups","최승철"],["정한","Jeonghan","윤정한"],["조슈아","Joshua","홍지수"],["준","Jun","문준휘"],
                 ["호시","Hoshi","권순영"],["원우","Wonwoo","전원우"],["우지","Woozi","이지훈"],["도겸","DK","이석민"],
                 ["민규","Mingyu","김민규"],["디에잇","The8","THE 8","서명호"],["승관","Seungkwan","부승관"],["버논","Vernon","최한솔"],["디노","Dino","이찬"]]},
    {"text": "aespa 멤버를 한 명 대세요",
     "answers": [["카리나","Karina","유지민"],["지젤","Giselle","우치나가 에리"],["윈터","Winter","김민정"],["닝닝","Ningning","닝이줘"]]},
    {"text": "IVE 멤버를 한 명 대세요",
     "answers": [["안유진","Yujin","유진"],["가을","Gaeul","김가을"],["레이","Rei","나오이레이"],["장원영","Wonyoung","원영"],
                 ["리즈","Liz","김지원"],["이서","Leeseo","이현서"]]},
    {"text": "SM엔터테인먼트에서 데뷔한 그룹을 하나 대세요",
     "answers": [["H.O.T.","에이치오티","핫"],["S.E.S.","에스이에스","SES"],["신화","Shinhwa"],["동방신기","TVXQ","東方神起"],
                 ["슈퍼주니어","Super Junior","슈주"],["소녀시대","Girls' Generation","SNSD","소시"],["샤이니","SHINee"],
                 ["f(x)","에프엑스"],["EXO","엑소"],["레드벨벳","Red Velvet"],["NCT","엔시티"],["NCT 127","엔시티127"],
                 ["NCT DREAM","엔시티드림","드림"],["WayV","웨이션브이"],["에스파","aespa"],["라이즈","RIIZE"],
                 ["NCT WISH","엔시티위시"],["하츠투하츠","Hearts2Hearts"]]}
  ]
  $json$;
begin
  insert into kq_quizzes(quiz_date, title, published)
  values (public.kq_today_kst(), '샘플 · 멤버 이름 대기', true)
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
