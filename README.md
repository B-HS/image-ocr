# OCR-Server
- manga_ocr -> 인식률이 구림
- 오브젝트 탐색 후 manga_ocr -> 오브젝트 탐색도 느리고 manga_ocr까지가니 10초가 넘음
> 아니 그러면 ocr따로 안 돌리고 그냥 llm한테 던지는게 더 좋지않나 ? 

1. gemini에 prompt를 빡세게 작성하고 image를 던짐
2. response에서 받는 좌표값, 번역값 등을 이미지에 합성
3. response -> 5-10초 걸리는 해피해피 일체화 사진 번역기 완성 !

# TODO
- 배포 (숨겨서..)
- 비밀프로젝트에 잘 연동해보기 
