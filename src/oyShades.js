// 올리브영 상세페이지의 '컬러 보기' 공식 발색 이미지에서 뽑은 호수별 색 (src 이미지 주소 = 근거)
// 만든 방법: scratchpad의 swatch.py — 립은 입술에 발린 부분의 대표색, 블러셔는 볼(발색)과 맨 피부를 비교해
// 앱이 기본 진하기로 그렸을 때 공식 사진과 같은 볼 색이 나오도록 계산한 색(color) + 사진 속 볼 색(look).
// AI가 색을 지어내지 않도록, 이름 검색 결과의 색은 이 표에 있는 제품만 써요.
// 확인일: 2026-12-03
export const OY_SHADES = [
  {
    "goodsNo": "A000000109650",
    "brand": "3CE",
    "name": "무드 레시피 페이스 블러쉬",
    "category": "blush",
    "keys": [
      "무드레시피",
      "블러"
    ],
    "shades": [
      {
        "name": "시티 모브",
        "color": "#ffb8cc",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2026/10/22/32f_22003036.jpg",
        "look": "#f1b0ad"
      },
      {
        "name": "누드 피치",
        "color": "#ffd3df",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2022/4/4190645559722078939.PNG",
        "look": "#e3ac96",
        "alias": [
          "nude peach"
        ]
      },
      {
        "name": "스모크드 페탈",
        "color": "#d18c9d",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2026/10/22/94a_22002712.jpg",
        "look": "#dda5a0"
      },
      {
        "name": "메이플 토스트",
        "color": "#ff8f89",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2026/11/19/1d1_19102207.jpg",
        "look": "#e8a59c"
      },
      {
        "name": "로즈 베이지",
        "color": "#ffc3ac",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2022/4/4801194430948289996.PNG",
        "look": "#e5a88c",
        "alias": [
          "rose beige"
        ]
      },
      {
        "name": "피그 다이브",
        "color": "#f2c5d8",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2024/2/8260094704244607459.jpg",
        "look": "#e0ada0",
        "alias": [
          "fig dive"
        ]
      },
      {
        "name": "풀스 인 러브",
        "color": "#ffebff",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2024/6/2730094221731630894.jpg",
        "look": "#f3b4b1"
      },
      {
        "name": "핑크 필터",
        "color": "#ffe7ff",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2024/10/6743389997269870287.jpg",
        "look": "#e9b4ad",
        "alias": [
          "pink filter"
        ]
      },
      {
        "name": "큐리어스 모브",
        "color": "#ffb4ef",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2026/1/6921590498033484520.jpg",
        "look": "#eaafb6"
      },
      {
        "name": "디렉터블",
        "color": "#ffe0ff",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2026/2/3997135330360419361.png",
        "look": "#f5b5b1"
      },
      {
        "name": "퓨어 케이크",
        "color": "#ffe0ff",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2026/2/9025926139957054954.png",
        "look": "#f8b5a5"
      },
      {
        "name": "피치 스플래시",
        "color": "#ffc2af",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2026/2/979827413646258924.png",
        "look": "#faae92"
      },
      {
        "name": "소프트 살몬",
        "color": "#ffab94",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2026/2/9188375828483498118.png",
        "look": "#fea88b"
      },
      {
        "name": "렛 미 스테이",
        "color": "#ffb8c1",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2026/4/6737050050127334402.png",
        "look": "#edafa1"
      },
      {
        "name": "모노 핑크",
        "color": "#ffcfe8",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2022/4/1186898725837986978.PNG",
        "look": "#e6aa97",
        "alias": [
          "mono pink",
          "monopink"
        ]
      },
      {
        "name": "스윗 오디티",
        "color": "#ffc2ca",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2026/10/08/dc8_08185810.jpg",
        "look": "#eaafa7"
      },
      {
        "name": "오드 아워",
        "color": "#ffe9ff",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2026/10/08/85e_08185815.jpg",
        "look": "#f0c0cd"
      },
      {
        "name": "언유주얼 데이",
        "color": "#bf849d",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2026/1/2976052211819616401.jpg",
        "look": "#cfa2a1"
      },
      {
        "name": "카인다 샤이",
        "color": "#fff0ff",
        "img": "https://image.oliveyoung.co.kr/cfimages/cf-goods/uploads/images/item/2023/10/925631006953740010.jpg",
        "look": "#eab9b5",
        "alias": [
          "kinda shy"
        ]
      }
    ]
  }
]
