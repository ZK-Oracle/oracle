import {passport,checkPassport} from './passport.mjs';
try{
 const args=process.argv.slice(2);
 if(args.length>1)throw Error('usage: node src/passport-cli.mjs [fingerprint]');
 console.log(JSON.stringify(args.length?checkPassport(args[0]):passport(),null,2));
}catch(e){console.error(e.message);process.exitCode=1}
