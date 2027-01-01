import glob,json,sys
from PIL import Image,ImageDraw
L=json.load(open('nt/liste.json'));F=sorted(glob.glob('nt/[0-9]*.png'));S=int(sys.argv[1]) if len(sys.argv)>1 else 20;C=int(sys.argv[2]) if len(sys.argv)>2 else 5;W=int(sys.argv[3]) if len(sys.argv)>3 else 390
for n in range(0,len(F),S):
    im=[Image.open(f).convert('RGB') for f in F[n:n+S]];h=int(max(i.height*W/i.width for i in im))+3;a=Image.new('RGB',(C*(W+3),h*-(-len(im)//C)),'white')
    for j,i in enumerate(im):
        t=i.resize((W,int(i.height*W/i.width)));k=int(F[n+j][-7:-4]);ImageDraw.Draw(t).text((4,2),L[k][1]+' '+L[k][2],fill='red');a.paste(t,(j%C*(W+3),j//C*h))
    a.save('nt_%d.png'%(n//S))
print(len(F),a.size)
