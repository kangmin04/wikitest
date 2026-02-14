import {join} from 'node:path'

export const indexpage =async (req,res) => {
    res.sendFile(join('/home/user/wikitest/wiki' , 'views' ,  'index.html'))
}