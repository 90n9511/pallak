# 사전 데이터

`dictionary.json`은 한국어 위키낱말사전 기여자의 일본어 항목을 Kaikki가 Wiktextract로 추출한 데이터의 가공본입니다. 이 파일은 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)으로 제공됩니다. 출처를 확인하거나 개별 항목의 기여 기록을 보려면 한국어 위키낱말사전에서 해당 표제어의 문서 역사를 열면 됩니다.

각 행의 첫 번째 값이 원문의 표제어입니다. 예를 들어 `食べる`의 출처는 [위키낱말사전 일본어 항목](https://ko.wiktionary.org/wiki/食べる#일본어)과 [문서 역사](https://ko.wiktionary.org/w/index.php?title=食べる&action=history)입니다.

- [한국어 위키낱말사전](https://ko.wiktionary.org/)
- [Kaikki 한국어판 출처 및 라이선스](https://kaikki.org/kowiktionary/index.html)
- [일본어 추출본 및 JSONL 다운로드](https://kaikki.org/kowiktionary/%EC%9D%BC%EB%B3%B8%EC%96%B4/index.html)

사용한 스냅샷은 2026-11-01 덤프의 2026-11-02 추출본입니다. 원본 JSONL의 SHA-256은 `31d822ad322fdcf187293b45d5829f5376a84cf7eb68c7d12a81f6f814aa3928`입니다. 받은 파일에 `python3 scripts/dictionary.py 원본.jsonl dictionary.json`을 실행하면 후보를 다시 생성합니다.

표제어, 읽는 법, 짧은 한국어 뜻만 남겼습니다. 가나 표제어 또는 명시된 가나 발음과 루비만 사용합니다. IPA만 있는 한자 단어는 제외합니다. 이형과 활용형 정의를 걸러내고 공백, 전각 문자와 끝 마침표를 정리한 뒤 중복을 제거했습니다. 표제어 4,985개에서 후보 6,599개를 제공합니다. 승인된 미리보기의 직접 작성 후보는 `app.js`에 따로 들어 있습니다. 사전 검색은 설치 파일에 포함된 데이터에서 실행됩니다.

