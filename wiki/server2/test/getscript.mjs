import {readFileSync} from 'node:fs'

const script = readFileSync('/home/user/wikitest/wiki/views/track.js' , 'utf-8')


const modifiedScript = script.replace('SESSION_CODE_PLACEHOLDER', '1111111');

// 이제 변경된 스크립트를 출력할 수 있습니다.
console.log(modifiedScript)