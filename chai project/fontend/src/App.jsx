import { useState } from 'react'
import axios from 'axios'
import { useEffect} from 'react'
import './App.css'

function App() {
  const [person, setPerson] = useState([])
  useEffect(() => {
    axios.get('/api/person')
    .then((response) => {
      setPerson(response.data)
    })
    .catch((error) => {
      console.error('Error fetching data:', error)
    })
  }, [])

  return (
    <>
    <h1>react working</h1>
    <ul>
      {person.map((eachPerson)=>{
        return(
          <li key={eachPerson.id}>{eachPerson.name}
          <p>{eachPerson.bio}</p>
          </li>
        )
      })}
    </ul>
    </>
  )
}

export default App
