# builds a mutated copy: base dist + raw (unminified) public js, served on 9371
E=$(cd $(dirname $0); pwd); S=$E/../src236; rm -rf $E/mut; cp -r $S/dist $E/mut; cp $S/public/*.js $E/mut/
