# 사전 데이터

팔락의 `dictionary.json`은 아래 공개 사전 자료에서 일본어 표기, 읽기, 짧은 한국어 뜻과 뜻풀이를 추린 오프라인 검색용 가공본입니다. 네 번째 값인 뜻풀이는 해당 항목을 확인할 수 있는 경우에 들어갑니다. 데이터 가공본은 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)으로 배포합니다. 같은 표기에 읽기나 뜻이 여러 개이면 여러 행에 나뉘어 들어갈 수 있습니다.

| 자료 | 사용 내용과 출처 |
| --- | --- |
| 한국어 위키낱말사전 기여자 | 기존 일본어 항목의 한국어 뜻과 읽기. [Kaikki 일본어 추출본](https://kaikki.org/kowiktionary/%EC%9D%BC%EB%B3%B8%EC%96%B4/index.html) |
| 일본어 위키낱말사전 기여자 | 한국어 항목에 실린 짧은 일본어 대응어를 역방향으로 연결. [Kaikki 한국어 추출본](https://kaikki.org/jawiktionary/%E6%9C%9D%E9%AE%AE%E8%AA%9E/index.html) |
| JMdict © James William Breen and Electronic Dictionary Research and Development Group | 일본어 표기와 가나 읽기, 일상 어휘 우선순위. [프로젝트 문서](https://www.edrdg.org/wiki/JMdict-EDICT_Dictionary_Project.html) · [라이선스](https://www.edrdg.org/edrdg/licence.html) · [jmdict-simplified JSON 변환본](https://github.com/scriptin/jmdict-simplified) |
| 국립국어원 한국어기초사전 | 한국어-일본어 학습사전의 대응어와 명시된 읽기, 한국어판의 뜻풀이. 한국어 표제와 동형어 번호, 뜻 번호가 두 판에서 일치할 때 연결합니다. [일본어판](https://krdict.korean.go.kr/jpn/mainAction) · [한국어판](https://krdict.korean.go.kr/kor/mainAction) · [CC BY-SA 2.0 KR](https://creativecommons.org/licenses/by-sa/2.0/kr/) · [Lyroxide 변환본](https://github.com/Lyroxide/yomitan-ko-dic/releases/tag/1.0.0) |
| OpenJLPT 및 Jonathan Waller | JLPT 학습 어휘를 우선 선정하기 위한 비공식 급수 분류. [OpenJLPT 출처 안내](https://github.com/evanclan/OpenJLPT/blob/0d1d3410bec90bd4098a7c72de820543cb4f707c/NOTICE.md) · [Waller 목록](https://www.tanos.co.uk/jlpt/) |

Kaikki는 Wiktextract를 사용해 위키낱말사전을 기계 판독용으로 추출합니다. 위키낱말사전의 개별 표제어 페이지에서 문서 역사를 열면 기여자를 확인할 수 있습니다. [한국어판](https://ko.wiktionary.org/) · [일본어판](https://ja.wiktionary.org/)

## 검색용 데이터 가공

기존 사전 항목을 보존하고, 한자 표기에서 읽기가 하나로 정해지는 경우 JMdict에서 가나 읽기를 보강합니다. 한국어 원문에 명시된 일본어 읽기는 JMdict와 대조합니다. 자주 찾는 표현과 뜻을 구분해야 하는 항목은 `scripts/dictionary-reviewed.tsv`에서 직접 정리합니다. 추가 후보는 학습 어휘 및 자주 쓰는 일본어 표기를 우선하여 선택합니다. 저장한 단어장 데이터는 브라우저에 보관됩니다.

JLPT 학습 어휘 우선순위는 비공식 목록을 바탕으로 합니다. [JLPT 공식 FAQ](https://www.jlpt.jp/e/faq/)

## 재생성

다음 입력을 사용합니다.

- Kaikki 한국어판 일본어 JSONL과 일본어판 한국어 JSONL. 모두 2026-11-01 덤프의 2026-11-02 추출본입니다. SHA-256은 각각 `31d822ad322fdcf187293b45d5829f5376a84cf7eb68c7d12a81f6f814aa3928`, `9d6d4273c476c180bf83d33caa3976fcd75cd900dd1e0847ef05fbf4603aaa48`입니다.
- `jmdict-eng-3.6.2+20261201004531.json.tgz`. [해당 릴리스](https://github.com/scriptin/jmdict-simplified/releases/tag/3.6.2%2B20261201004531)
- `KO-JA.KRDICT.No.Examples.zip`과 `Monolingual.KRDICT.No.Examples.zip`. 두 변환본은 2024-08-12 빌드입니다. [Lyroxide 1.0.0 릴리스](https://github.com/Lyroxide/yomitan-ko-dic/releases/tag/1.0.0)
- OpenJLPT `0d1d3410bec90bd4098a7c72de820543cb4f707c`의 `data/csv/vocab-n1.csv`부터 `vocab-n5.csv`. [해당 버전의 CSV](https://github.com/evanclan/OpenJLPT/tree/0d1d3410bec90bd4098a7c72de820543cb4f707c/data/csv)

```sh
python3 scripts/dictionary.py ko-wiktionary-ja.jsonl dictionary.json \
  --reverse ja-wiktionary-ko.jsonl --jmdict jmdict-eng.json.tgz \
  --krdict KO-JA.KRDICT.No.Examples.zip \
  --krdict-definitions Monolingual.KRDICT.No.Examples.zip \
  --levels vocab-n5.csv vocab-n4.csv vocab-n3.csv vocab-n2.csv vocab-n1.csv
```

## JMdict 업데이트

웹 배포를 유지하는 동안 매월 최신 JMdict 릴리스를 확인합니다. 새 버전이 있으면 팔락 개발 폴더에서 위 재생성 명령의 JMdict 입력을 최신 JSON으로 바꾸고, 사용한 릴리스를 이 문서에 기록합니다. `npm test`와 `npm run build`로 결과를 확인한 뒤 새 검색 데이터와 출처 문서를 함께 배포합니다. [EDRDG 업데이트 조건](https://www.edrdg.org/edrdg/licence.html)

