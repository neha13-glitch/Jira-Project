import {Select , SelectGroup, SelectValue, SelectTrigger, SelectContent, SelectLabel, SelectItem, SelectSeparator} from '@/components/ui/select';    
import { Button } from './components/ui/button';
import { CardContent , Card ,CardFooter,CardDescription,CardHeader,CardTitle } from './components/ui/card';


function SelectDemo() {
  return (
    <Select>
      <SelectTrigger>
        <SelectValue placeholder="Choose an option" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
        <SelectItem value="cherry">Cherry</SelectItem>
      </SelectContent>
    </Select>
  )
}

function ButtonDemo() {
  return (
    <Button variant="ghost" size="lg">
      Click Me
    </Button>
  )
}

function CardDemo(){
    return(
<Card>
      <CardHeader>
        <CardTitle>Card Title</CardTitle>
        <CardDescription>This is a description of the card.</CardDescription>
      </CardHeader>
      <CardContent>
        This is the content of the card. It can contain any elements you like.
      </CardContent>
      <CardFooter>
      </CardFooter>
    </Card>
    )
}




export {SelectDemo, ButtonDemo, CardDemo};

